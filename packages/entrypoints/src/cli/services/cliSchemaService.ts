import { toJsonSchema } from "@valibot/to-json-schema";
import {
  createService,
  documentation as documentationSymbol,
  layerSchemas,
} from "@compeer-ai/framework";
import * as v from "valibot";
import type {
  ExposedService,
  JsonSchema,
  Layer,
  LayerInfo,
  OptionInfo,
  Schema,
  ServiceInfo,
  ValibotSchemaShape,
} from "../types";

export const cliSchemaService = createService()(function ({ layer, result }) {
  const wrapperSchemaTypes = new Set([
    "optional",
    "exactOptional",
    "nullable",
    "nullish",
    "undefinedable",
    "nonOptional",
    "nonNullable",
    "nonNullish",
  ]);

  const toFlag = layer({
    input: v.object({ key: v.string() }),
  })(function ({ key }) {
    const flag = key.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
    if (!/^[a-z][a-z0-9-]*$/.test(flag) || flag === "help") {
      return result.error(`Cannot expose input field ${key} as a CLI option.`);
    }
    return result.ok(flag);
  });

  const describeValibotType = layer({
    input: v.object({ schema: v.unknown() }),
  })(function ({ schema }) {
    function describe(shape: ValibotSchemaShape): string | undefined {
      if (wrapperSchemaTypes.has(shape.type)) {
        if (shape.wrapped) {
          return describe(shape.wrapped);
        }
        return shape.type;
      }
      if (shape.type === "pipe") {
        const firstPipe = shape.pipe?.[0];
        if (firstPipe) {
          return describe(firstPipe);
        }
        return "pipe";
      }
      if (shape.type === "array") {
        if (shape.item) {
          const itemType = describe(shape.item);
          if (itemType) {
            return `${itemType}[]`;
          }
        }
        return "array";
      }
      return shape.type;
    }
    return result.ok(describe(schema as ValibotSchemaShape) ?? null);
  });

  const deriveValibotDescription = layer({
    input: v.object({ schema: v.unknown() }),
  })(function ({ schema }) {
    function derive(shape: ValibotSchemaShape): string | undefined {
      const description = v.getDescription(shape as never);
      if (description !== undefined) {
        return description;
      }
      if (shape.wrapped) {
        const wrappedDescription = derive(shape.wrapped);
        if (wrappedDescription !== undefined) {
          return wrappedDescription;
        }
      }
      if (shape.pipe) {
        for (const item of shape.pipe) {
          const pipeDescription = derive(item);
          if (pipeDescription !== undefined) {
            return pipeDescription;
          }
        }
      }
      return undefined;
    }
    return result.ok(derive(schema as ValibotSchemaShape) ?? null);
  });

  const createOptionInfo = layer({
    input: v.object({
      key: v.string(),
      property: v.unknown(),
      required: v.boolean(),
      valibotSchema: v.unknown(),
    }),
  })(function ({ key, property, required, valibotSchema }) {
    const [flag, flagError] = toFlag({ key });
    if (flagError !== null || flag === null) {
      return result.error(flagError ?? "failed to create flag");
    }
    const propertySchema = property as JsonSchema;
    const shape = valibotSchema as ValibotSchemaShape;
    let description = propertySchema.description;
    if (description === undefined) {
      const [derived, derivedError] = deriveValibotDescription({
        schema: shape,
      });
      if (derivedError !== null) {
        return result.error(derivedError);
      }
      description = derived ?? undefined;
    }
    let defaultValue = propertySchema.default;
    if (defaultValue === undefined) {
      const valibotDefault = v.getDefault(shape as never);
      if (valibotDefault !== undefined) {
        defaultValue = valibotDefault;
      }
    }
    const [describedType, describeError] = describeValibotType({
      schema: shape,
    });
    if (describeError !== null) {
      return result.error(describeError);
    }
    let type = describedType ?? undefined;
    if (type === undefined) {
      if (Array.isArray(propertySchema.type)) {
        type = propertySchema.type.join("|");
      } else {
        type = propertySchema.type;
      }
    }
    return result.ok({
      key,
      flag,
      usage: `--${flag} ${propertySchema.type === "boolean" ? "[value]" : "<value>"}`,
      description,
      required,
      defaultValue,
      type,
      schema: propertySchema,
    });
  });

  const createLayerInfo = layer({
    input: v.object({
      serviceName: v.string(),
      layerName: v.string(),
      layer: v.unknown(),
    }),
  })(function ({ serviceName, layerName, layer: layerDefinition }) {
    const definition = layerDefinition as Layer;
    const inputSchema = definition[layerSchemas].input;
    const schema = toJsonSchema(inputSchema, {
      target: "draft-2020-12",
      typeMode: "input",
      errorMode: "ignore",
    }) as JsonSchema;
    if (schema.type !== "object" || !schema.properties) {
      return result.error(
        `CLI input for ${serviceName}.${layerName} must be an object schema.`,
      );
    }
    const valibotEntries =
      (
        inputSchema as Schema & {
          entries?: Record<string, Schema>;
        }
      ).entries ?? {};
    const options: OptionInfo[] = [];
    const flags = new Set<string>();
    for (const [key, property] of Object.entries(schema.properties)) {
      const valibotSchema = (valibotEntries[key] ??
        inputSchema) as unknown as ValibotSchemaShape;
      const [option, optionError] = createOptionInfo({
        key,
        property,
        required: schema.required?.includes(key) ?? false,
        valibotSchema,
      });
      if (optionError !== null || option === null) {
        return result.error(optionError ?? "failed to create option info");
      }
      if (flags.has(option.flag)) {
        return result.error(`Conflicting CLI option for input field ${key}.`);
      }
      flags.add(option.flag);
      options.push(option);
    }
    return result.ok({
      name: layerName,
      layer: definition,
      description: definition[documentationSymbol],
      options,
    });
  });

  const createServiceInfos = layer({
    input: v.object({ services: v.unknown() }),
  })(function ({ services }) {
    const exposedServices = services as Record<string, ExposedService>;
    const serviceInfos: ServiceInfo[] = [];
    for (const [serviceName, service] of Object.entries(exposedServices)) {
      const layers: LayerInfo[] = [];
      for (const [layerName, layerDefinition] of Object.entries(service)) {
        if (
          layerDefinition === null ||
          typeof layerDefinition !== "function" ||
          !layerDefinition[layerSchemas]
        ) {
          continue;
        }
        const [layerInfo, layerInfoError] = createLayerInfo({
          serviceName,
          layerName,
          layer: layerDefinition,
        });
        if (layerInfoError !== null || layerInfo === null) {
          return result.error(layerInfoError ?? "failed to create layer info");
        }
        layers.push(layerInfo);
      }
      serviceInfos.push({
        name: serviceName,
        description: service[documentationSymbol],
        layers,
      });
    }
    return result.ok(serviceInfos);
  });

  return {
    toFlag,
    describeValibotType,
    deriveValibotDescription,
    createOptionInfo,
    createLayerInfo,
    createServiceInfos,
  };
});
