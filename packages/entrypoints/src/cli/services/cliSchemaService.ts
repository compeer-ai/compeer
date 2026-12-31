import { toJsonSchema } from "@valibot/to-json-schema";
import { documentation as documentationSymbol } from "@compeer-ai/core/documentation";
import { layerSchemas } from "@compeer-ai/core/exposed-service";
import { createService } from "@compeer-ai/core/service";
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
  const camelCasePattern = /([a-z0-9])([A-Z])/g;
  const flagPattern = /^[a-z][a-z0-9-]*$/;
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
    const flag = key.replace(camelCasePattern, "$1-$2").toLowerCase();
    if (!flagPattern.test(flag) || flag === "help") {
      return result.error(`Cannot expose input field ${key} as a CLI option.`);
    }
    return result.ok(flag);
  });

  const createOptionInfo = layer({
    input: v.object({
      key: v.string(),
      property: v.unknown(),
      required: v.boolean(),
      valibotSchema: v.unknown(),
    }),
  })(function ({ key, property, required, valibotSchema }) {
    function describeValibotType(shape: ValibotSchemaShape): string {
      if (wrapperSchemaTypes.has(shape.type)) {
        if (shape.wrapped) {
          return describeValibotType(shape.wrapped);
        }
        return shape.type;
      }
      if (shape.type === "pipe") {
        const firstPipe = shape.pipe?.[0];
        if (firstPipe) {
          return describeValibotType(firstPipe);
        }
        return "pipe";
      }
      if (shape.type === "array") {
        if (shape.item) {
          const itemType = describeValibotType(shape.item);
          if (itemType) {
            return `${itemType}[]`;
          }
        }
        return "array";
      }
      return shape.type;
    }

    function deriveValibotDescription(
      shape: ValibotSchemaShape,
    ): string | undefined {
      const description = v.getDescription(shape as never);
      if (description !== undefined) {
        return description;
      }
      if (shape.wrapped) {
        const wrappedDescription = deriveValibotDescription(shape.wrapped);
        if (wrappedDescription !== undefined) {
          return wrappedDescription;
        }
      }
      if (shape.pipe) {
        for (const item of shape.pipe) {
          const pipeDescription = deriveValibotDescription(item);
          if (pipeDescription !== undefined) {
            return pipeDescription;
          }
        }
      }
      return undefined;
    }

    const [flag, flagError] = toFlag({ key });
    if (flagError !== null) {
      return result.error(flagError);
    }
    if (flag === null) {
      return result.error("failed to create flag");
    }
    const propertySchema = property as JsonSchema;
    const shape = valibotSchema as ValibotSchemaShape;
    let description = propertySchema.description;
    if (description === undefined) {
      description = deriveValibotDescription(shape);
    }
    let defaultValue = propertySchema.default;
    if (defaultValue === undefined) {
      const valibotDefault = v.getDefault(shape as never);
      if (valibotDefault !== undefined) {
        defaultValue = valibotDefault;
      }
    }
    const type = describeValibotType(shape);
    return result.ok({
      key,
      flag,
      usage: `--${flag} ${type === "boolean" ? "[value]" : "<value>"}`,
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
    const schemaWithEntries = inputSchema as Schema & {
      entries?: Record<string, Schema>;
    };
    let valibotEntries: Record<string, Schema> = {};
    if (schemaWithEntries.entries !== undefined) {
      valibotEntries = schemaWithEntries.entries;
    }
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
      if (optionError !== null) {
        return result.error(optionError);
      }
      if (option === null) {
        return result.error("failed to create option info");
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
        if (layerInfoError !== null) {
          return result.error(layerInfoError);
        }
        if (layerInfo === null) {
          return result.error("failed to create layer info");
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
    createOptionInfo,
    createLayerInfo,
    createServiceInfos,
  };
});
