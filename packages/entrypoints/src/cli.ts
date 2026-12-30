import { toJsonSchema } from "@valibot/to-json-schema";
import type * as v from "valibot";
import {
  documentation as documentationSymbol,
  layerSchemas,
  type EntrypointOptions,
  type ExposedResult,
} from "@compeer-ai/framework";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;
type Layer = ((
  input: never,
  context: never,
) => Promise<ExposedResult<unknown, unknown>>) & {
  [layerSchemas]: { input: Schema; output: Schema };
} & {
  [documentationSymbol]?: string;
};
type ExposedService = Record<string, Layer> & {
  [documentationSymbol]?: string;
};
type JsonSchema = {
  type?: string | string[];
  properties?: Record<string, JsonSchema>;
  required?: string[];
  description?: string;
  default?: unknown;
};

type OptionInfo = {
  key: string;
  flag: string;
  usage: string;
  description: string | undefined;
  required: boolean;
  defaultValue: unknown;
  schema: JsonSchema;
};

type LayerInfo = {
  name: string;
  layer: Layer;
  description: string | undefined;
  options: OptionInfo[];
};

type ServiceInfo = {
  name: string;
  description: string | undefined;
  layers: LayerInfo[];
};

type ParsedOption = {
  key: string;
  flag: string;
  value: unknown;
};

class CLIError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CLIError";
  }
}

function toFlag(key: string): string {
  const flag = key.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
  if (!/^[a-z][a-z0-9-]*$/.test(flag) || flag === "help") {
    throw new Error(`Cannot expose input field ${key} as a CLI option.`);
  }
  return flag;
}

function parseOption(value: string | boolean, schema: JsonSchema): unknown {
  if (schema.type === "string") {
    return value;
  }
  if (schema.type === "boolean") {
    if (value === true || value === "true") {
      return true;
    }
    if (value === false || value === "false") {
      return false;
    }
    throw new CLIError("expected true or false.");
  }
  if (schema.type === "number" || schema.type === "integer") {
    if (
      typeof value !== "string" ||
      value.trim() === "" ||
      !Number.isFinite(Number(value))
    ) {
      throw new CLIError("expected a number.");
    }
    return Number(value);
  }
  try {
    return JSON.parse(String(value));
  } catch {
    throw new CLIError("expected a JSON value.");
  }
}

function formatOptionValue(schema: JsonSchema): string {
  if (schema.type === "boolean") {
    return "[value]";
  }
  return "<value>";
}

function createOptionInfo(
  key: string,
  property: JsonSchema,
  required: boolean,
): OptionInfo {
  const flag = toFlag(key);
  return {
    key,
    flag,
    usage: `--${flag} ${formatOptionValue(property)}`,
    description: property.description,
    required,
    defaultValue: property.default,
    schema: property,
  };
}

function createLayerInfo(
  serviceName: string,
  layerName: string,
  layer: Layer,
): LayerInfo {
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
  const options: OptionInfo[] = [];
  const flags = new Set<string>();
  for (const [key, property] of Object.entries(schema.properties)) {
    const option = createOptionInfo(
      key,
      property,
      schema.required?.includes(key) ?? false,
    );
    if (flags.has(option.flag)) {
      throw new Error(`Conflicting CLI option for input field ${key}.`);
    }
    flags.add(option.flag);
    options.push(option);
  }
  return {
    name: layerName,
    layer,
    description: layer[documentationSymbol],
    options,
  };
}

function createServiceInfos(
  services: Record<string, ExposedService>,
): ServiceInfo[] {
  const serviceInfos: ServiceInfo[] = [];
  for (const [serviceName, service] of Object.entries(services)) {
    const layers: LayerInfo[] = [];
    for (const [layerName, layer] of Object.entries(service)) {
      if (
        layer === null ||
        typeof layer !== "function" ||
        !layer[layerSchemas]
      ) {
        continue;
      }
      layers.push(createLayerInfo(serviceName, layerName, layer));
    }
    serviceInfos.push({
      name: serviceName,
      description: service[documentationSymbol],
      layers,
    });
  }
  return serviceInfos;
}

function padOption(option: string, width: number): string {
  if (option.length >= width) {
    return option;
  }
  return option + " ".repeat(width - option.length);
}

function createRootHelp(programName: string, services: ServiceInfo[]): string {
  const lines = [
    `Usage: ${programName} <service> <command> [options]`,
    "",
    "Commands:",
  ];
  const commandWidth = Math.max(
    "help [command]".length,
    ...services.map(function (service) {
      return service.name.length;
    }),
  );
  for (const service of services) {
    const description = service.description ? `  ${service.description}` : "";
    lines.push(
      `  ${padOption(service.name, commandWidth)}${description}`.trimEnd(),
    );
  }
  lines.push(
    `  ${padOption("help [command]", commandWidth)}  display help for command`,
  );
  lines.push("", "Options:", "  -h, --help  display help for command");
  return lines.join("\n");
}

function createServiceHelp(programName: string, service: ServiceInfo): string {
  const lines = [`Usage: ${programName} ${service.name} <command> [options]`];
  if (service.description) {
    lines.push("", service.description);
  }
  lines.push("", "Commands:");
  const commandWidth = Math.max(
    "help [command]".length,
    ...service.layers.map(function (layer) {
      return layer.name.length;
    }),
  );
  for (const layer of service.layers) {
    const description = layer.description ? `  ${layer.description}` : "";
    lines.push(
      `  ${padOption(layer.name, commandWidth)}${description}`.trimEnd(),
    );
  }
  lines.push(
    `  ${padOption("help [command]", commandWidth)}  display help for command`,
  );
  lines.push("", "Options:", "  -h, --help  display help for command");
  return lines.join("\n");
}

function createLayerHelp(
  programName: string,
  service: ServiceInfo,
  layer: LayerInfo,
): string {
  const lines = [
    `Usage: ${programName} ${service.name} ${layer.name} [options]`,
  ];
  if (layer.description) {
    lines.push("", layer.description);
  }
  lines.push("", "Options:");
  const usageWidth = Math.max(
    "-h, --help".length,
    ...layer.options.map(function (option) {
      return option.usage.length;
    }),
  );
  for (const option of layer.options) {
    const details: string[] = [];
    const type = Array.isArray(option.schema.type)
      ? option.schema.type.join("|")
      : option.schema.type;
    if (type) {
      details.push(type);
    }
    if (option.required) {
      details.push("required");
    }
    if (option.defaultValue !== undefined) {
      details.push(`default: ${JSON.stringify(option.defaultValue)}`);
    }
    const description = [
      option.description,
      details.length > 0 ? `(${details.join(", ")})` : undefined,
    ]
      .filter(function (value): value is string {
        return value !== undefined && value !== "";
      })
      .join(" ");
    lines.push(
      `  ${padOption(option.usage, usageWidth)}  ${description}`.trimEnd(),
    );
  }
  lines.push(
    `  ${padOption("-h, --help", usageWidth)}  display help for command`,
  );
  return lines.join("\n");
}

function isHelpFlag(value: string): boolean {
  return value === "--help" || value === "-h";
}

function isKnownService(
  services: Record<string, ExposedService>,
  name: string | undefined,
): name is string {
  return name !== undefined && Object.hasOwn(services, name);
}

function isKnownLayer(
  services: Record<string, ExposedService>,
  serviceName: string,
  layerName: string | undefined,
): layerName is string {
  if (!isKnownService(services, serviceName) || layerName === undefined) {
    return false;
  }
  return Object.hasOwn(services[serviceName] ?? {}, layerName);
}

function looksLikeExecutable(value: string | undefined): boolean {
  if (value === undefined) {
    return false;
  }
  return /(?:^|[\\/])(?:node|bun)(?:\.exe)?$/.test(value);
}

function resolveArguments(
  argv: string[],
  services: Record<string, ExposedService>,
): { args: string[]; programName: string } {
  if (argv.length === 0) {
    return { args: [], programName: "cli" };
  }
  if (looksLikeExecutable(argv[0])) {
    const script = argv[1];
    const programName =
      script === undefined
        ? "cli"
        : script
            .split(/[\\/]/)
            .pop()
            ?.replace(/\.[cm]?[jt]sx?$/, "") || "cli";
    return { args: argv.slice(2), programName };
  }
  for (let index = 0; index < Math.min(argv.length, 3); index++) {
    const candidate = argv[index];
    if (
      isKnownService(services, candidate) &&
      (argv[index + 1] === undefined ||
        argv[index + 1]?.startsWith("-") ||
        isKnownLayer(services, candidate, argv[index + 1]))
    ) {
      const previous = argv[index - 1] ?? "cli";
      const programName =
        index > 0
          ? previous
              .split(/[\\/]/)
              .pop()
              ?.replace(/\.[cm]?[jt]sx?$/, "") || "cli"
          : "cli";
      return { args: argv.slice(index), programName };
    }
  }
  if (argv[0]?.startsWith("-") || argv[0] === "help") {
    return { args: argv, programName: "cli" };
  }
  if (argv.length >= 2 && !argv[0]?.startsWith("-")) {
    return { args: argv.slice(1), programName: argv[0] ?? "cli" };
  }
  return { args: argv, programName: "cli" };
}

function formatError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

function findOption(layer: LayerInfo, flag: string): OptionInfo | undefined {
  return layer.options.find(function (option) {
    return option.flag === flag;
  });
}

function parseLayerInput(layer: LayerInfo, args: string[]): ParsedOption[] {
  const parsed: ParsedOption[] = [];
  const provided = new Set<string>();
  let index = 0;
  let stopOptions = false;
  while (index < args.length) {
    const token = args[index];
    if (token === undefined) {
      break;
    }
    index++;
    if (stopOptions) {
      throw new CLIError(`unexpected argument '${token}'`);
    }
    if (token === "--") {
      stopOptions = true;
      continue;
    }
    if (isHelpFlag(token)) {
      return [];
    }
    if (!token.startsWith("-")) {
      throw new CLIError(`unexpected argument '${token}'`);
    }
    if (!token.startsWith("--")) {
      throw new CLIError(`unknown option '${token}'`);
    }
    const equalsIndex = token.indexOf("=");
    let name =
      equalsIndex === -1 ? token.slice(2) : token.slice(2, equalsIndex);
    const inlineValue =
      equalsIndex === -1 ? undefined : token.slice(equalsIndex + 1);
    let negated = false;
    if (name.startsWith("no-")) {
      const positiveFlag = name.slice(3);
      const positiveOption = findOption(layer, positiveFlag);
      if (positiveOption?.schema.type === "boolean") {
        name = positiveFlag;
        negated = true;
      }
    }
    const option = findOption(layer, name);
    if (!option) {
      throw new CLIError(`unknown option '${token}'`);
    }
    let value: string | boolean;
    if (option.schema.type === "boolean") {
      if (negated) {
        if (inlineValue !== undefined) {
          throw new CLIError(
            `option '--no-${option.flag}' does not take a value`,
          );
        }
        value = false;
      } else if (inlineValue !== undefined) {
        value = inlineValue;
      } else {
        const next = args[index];
        if (next === "true" || next === "false") {
          index++;
          value = next;
        } else {
          value = true;
        }
      }
    } else if (inlineValue !== undefined) {
      value = inlineValue;
    } else {
      const next = args[index];
      if (next === undefined || next === "--" || isHelpFlag(next)) {
        throw new CLIError(`option '--${option.flag}' argument missing`);
      }
      if (next.startsWith("--") && findOption(layer, next.slice(2))) {
        throw new CLIError(`option '--${option.flag}' argument missing`);
      }
      index++;
      value = next;
    }
    try {
      const parsedValue = parseOption(value, option.schema);
      const existingIndex = parsed.findIndex(function (item) {
        return item.key === option.key;
      });
      if (existingIndex === -1) {
        parsed.push({ key: option.key, flag: option.flag, value: parsedValue });
      } else {
        parsed[existingIndex] = {
          key: option.key,
          flag: option.flag,
          value: parsedValue,
        };
      }
      provided.add(option.key);
    } catch (error) {
      throw new CLIError(
        `invalid value for '--${option.flag}': ${formatError(error)}`,
      );
    }
  }
  for (const option of layer.options) {
    if (option.required && !provided.has(option.key)) {
      throw new CLIError(`required option '${option.usage}' not specified`);
    }
  }
  return parsed;
}

function containsHelpFlag(args: string[]): boolean {
  for (const arg of args) {
    if (arg === "--") {
      return false;
    }
    if (isHelpFlag(arg)) {
      return true;
    }
  }
  return false;
}

function printHelp(text: string): never {
  process.stdout.write(`${text}\n`);
  process.exit(0);
  throw new Error("CLI help exited");
}

function exitWithError(error: unknown): never {
  process.stderr.write(`${formatError(error)}\n`);
  process.exit(1);
  throw new Error("CLI exited with an error");
}

export class CLIProgram {
  private readonly services: Record<string, ExposedService>;
  private readonly serviceInfos: ServiceInfo[];
  private readonly execute: (
    serviceName: string,
    layerName: string,
    layer: Layer,
    input: Record<string, unknown>,
  ) => Promise<ExposedResult<unknown, unknown>>;

  constructor(
    services: Record<string, ExposedService>,
    execute: (
      serviceName: string,
      layerName: string,
      layer: Layer,
      input: Record<string, unknown>,
    ) => Promise<ExposedResult<unknown, unknown>>,
  ) {
    this.services = services;
    this.serviceInfos = createServiceInfos(services);
    this.execute = execute;
  }

  private findServiceInfo(name: string): ServiceInfo | undefined {
    return this.serviceInfos.find(function (service) {
      return service.name === name;
    });
  }

  private findLayerInfo(
    service: ServiceInfo,
    name: string,
  ): LayerInfo | undefined {
    return service.layers.find(function (layer) {
      return layer.name === name;
    });
  }

  private async runCommand(programName: string, args: string[]): Promise<void> {
    if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
      printHelp(createRootHelp(programName, this.serviceInfos));
    }
    if (args[0] === "help") {
      const [serviceName, layerName] = args.slice(1);
      if (serviceName === undefined) {
        printHelp(createRootHelp(programName, this.serviceInfos));
      }
      const service = this.findServiceInfo(serviceName);
      if (!service) {
        throw new CLIError(`unknown command '${serviceName}'`);
      }
      if (layerName === undefined) {
        printHelp(createServiceHelp(programName, service));
      }
      const layer = this.findLayerInfo(service, layerName);
      if (!layer) {
        throw new CLIError(`unknown command '${layerName}'`);
      }
      printHelp(createLayerHelp(programName, service, layer));
    }
    const serviceName = args[0];
    if (serviceName?.startsWith("-")) {
      throw new CLIError(`unknown option '${serviceName}'`);
    }
    if (
      serviceName === undefined ||
      !isKnownService(this.services, serviceName)
    ) {
      throw new CLIError(`unknown command '${serviceName ?? ""}'`);
    }
    const service = this.findServiceInfo(serviceName);
    if (!service) {
      throw new CLIError(`unknown command '${serviceName}'`);
    }
    if (args.length === 1 || isHelpFlag(args[1] ?? "")) {
      printHelp(createServiceHelp(programName, service));
    }
    if (args[1] === "help") {
      const layerName = args[2];
      if (layerName === undefined) {
        printHelp(createServiceHelp(programName, service));
      }
      const layer = this.findLayerInfo(service, layerName);
      if (!layer) {
        throw new CLIError(`unknown command '${layerName}'`);
      }
      printHelp(createLayerHelp(programName, service, layer));
    }
    const layerName = args[1] ?? "";
    const layer = this.findLayerInfo(service, layerName);
    if (!layer || !isKnownLayer(this.services, serviceName, layerName)) {
      throw new CLIError(`unknown command '${layerName}'`);
    }
    const rest = args.slice(2);
    if (containsHelpFlag(rest)) {
      printHelp(createLayerHelp(programName, service, layer));
    }
    const parsed = parseLayerInput(layer, rest);
    const input: Record<string, unknown> = {};
    for (const item of parsed) {
      input[item.key] = item.value;
    }
    const [value, error] = await this.execute(
      serviceName,
      layerName,
      layer.layer,
      input,
    );
    if (error !== null) {
      process.stderr.write(`${JSON.stringify(error.error)}\n`);
      process.exit(1);
    }
    process.stdout.write(`${JSON.stringify(value)}\n`);
  }

  async parseAsync(argv: string[] = process.argv): Promise<CLIProgram> {
    const { args, programName } = resolveArguments(argv, this.services);
    try {
      await this.runCommand(programName, args);
    } catch (error) {
      exitWithError(error instanceof Error ? `error: ${error.message}` : error);
    }
    return this;
  }

  parse(argv: string[] = process.argv): CLIProgram {
    void this.parseAsync(argv);
    return this;
  }

  helpInformation(): string {
    return createRootHelp("cli", this.serviceInfos);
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
  return new CLIProgram(services, execute);
}
