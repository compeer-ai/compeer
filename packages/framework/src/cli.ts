import { toJsonSchema } from "@valibot/to-json-schema";
import { Command, InvalidArgumentError, Option } from "commander";
import type * as v from "valibot";
import type { EntrypointOptions } from "./entrypointContext";
import type { ExposedResult } from "./exposedResult";
import { layerSchemas } from "./exposedService";
import type { Result } from "./result";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;
type Layer = ((
  input: never,
  context: never,
) => Promise<ExposedResult<unknown, unknown>>) & {
  [layerSchemas]: { input: Schema; output: Schema };
};
type ExposedService = Record<string, Layer>;
type JsonSchema = {
  type?: string;
  properties?: Record<string, JsonSchema>;
  required?: string[];
  description?: string;
};

function parseOption(value: string | boolean, schema: JsonSchema): unknown {
  if (schema.type === "string") {
    return value;
  }
  if (schema.type === "boolean") {
    if (value === true || value === "true") {
      return true;
    }
    if (value === "false") {
      return false;
    }
    throw new InvalidArgumentError("Expected true or false.");
  }
  if (schema.type === "number" || schema.type === "integer") {
    if (
      typeof value !== "string" ||
      value.trim() === "" ||
      !Number.isFinite(Number(value))
    ) {
      throw new InvalidArgumentError("Expected a number.");
    }
    return Number(value);
  }
  try {
    return JSON.parse(String(value));
  } catch {
    throw new InvalidArgumentError("Expected a JSON value.");
  }
}

export function createCLI<S extends Record<string, ExposedService>>(
  services: S,
  ...[options]: EntrypointOptions<S, void>
) {
  return buildCLI(
    services,
    async function (_serviceName, _layerName, layer, input) {
      const context = await options?.context?.();
      return layer(input as never, context as never);
    },
  );
}

export function buildCLI(
  services: Record<string, ExposedService>,
  execute: (
    serviceName: string,
    layerName: string,
    layer: Layer,
    input: Record<string, unknown>,
  ) => Promise<ExposedResult<unknown, unknown>>,
) {
  const cli = new Command();
  for (const [serviceName, service] of Object.entries(services)) {
    const serviceCommand = cli.command(serviceName);
    for (const [layerName, layer] of Object.entries(service)) {
      const schema = toJsonSchema(layer[layerSchemas].input, {
        target: "draft-2020-12",
        typeMode: "input",
        errorMode: "ignore",
      }) as JsonSchema;
      if (schema.type !== "object" || !schema.properties) {
        throw new Error(
          `CLI input for ${serviceName}.${layerName} must be an object schema.`,
        );
      }
      const command = serviceCommand.command(layerName);
      const options: { key: string; option: Option; schema: JsonSchema }[] = [];
      const attributes = new Set<string>();
      for (const [key, property] of Object.entries(schema.properties)) {
        const flag = key.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
        if (!/^[a-z][a-z0-9-]*$/.test(flag) || flag === "help") {
          throw new Error(`Cannot expose input field ${key} as a CLI option.`);
        }
        const option = new Option(
          `--${flag} ${property.type === "boolean" ? "[value]" : "<value>"}`,
          property.description,
        );
        if (schema.required?.includes(key)) {
          option.makeOptionMandatory();
        }
        if (attributes.has(option.attributeName())) {
          throw new Error(`Conflicting CLI option for input field ${key}.`);
        }
        attributes.add(option.attributeName());
        command.addOption(option);
        options.push({ key, option, schema: property });
      }
      command.action(async function () {
        const values = command.opts();
        const input: Record<string, unknown> = {};
        for (const { key, option, schema: property } of options) {
          const value = values[option.attributeName()];
          if (value !== undefined) {
            try {
              input[key] = parseOption(value, property);
            } catch (error) {
              command.error(
                `Invalid value for --${option.long?.slice(2)}: ${String(error)}`,
              );
            }
          }
        }
        const [value, error] = await execute(
          serviceName,
          layerName,
          layer,
          input,
        );
        if (error !== null) {
          console.error(JSON.stringify(error.error));
          process.exit(1);
        }
        console.log(JSON.stringify(value));
      });
    }
  }
  return cli;
}
