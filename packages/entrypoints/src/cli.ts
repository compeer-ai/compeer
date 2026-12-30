import { toJsonSchema } from "@valibot/to-json-schema";
import * as v from "valibot";
import {
  createService,
  createUtility,
  documentation as documentationSymbol,
  layerSchemas,
  result,
  type EntrypointOptions,
  type ExposedResult,
  type Result,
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

type ValibotSchemaShape = {
  type?: string;
  wrapped?: ValibotSchemaShape;
  item?: ValibotSchemaShape;
  pipe?: ValibotSchemaShape[];
};

type OptionInfo = {
  key: string;
  flag: string;
  usage: string;
  description: string | undefined;
  required: boolean;
  defaultValue: unknown;
  type: string | undefined;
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

export type CLIRuntime = {
  parseAsync: (argv?: string[]) => Promise<CLIRuntime>;
  parse: (argv?: string[]) => CLIRuntime;
  helpInformation: () => string;
};

type CLIServiceFailure =
  { kind: "cli"; message: string } | { kind: "execution"; error: unknown };

type CLIServiceOutcome =
  { kind: "help"; text: string } | { kind: "output"; value: unknown };

const WRAPPER_SCHEMA_TYPES = new Set([
  "optional",
  "exactOptional",
  "nullable",
  "nullish",
  "undefinedable",
  "nonOptional",
  "nonNullable",
  "nonNullish",
]);

function toFlag(key: string): string {
  const camelCaseBoundaryPattern = /([a-z0-9])([A-Z])/g;
  const cliFlagPattern = /^[a-z][a-z0-9-]*$/;
  const flag = key.replace(camelCaseBoundaryPattern, "$1-$2").toLowerCase();
  if (!cliFlagPattern.test(flag) || flag === "help") {
    throw new Error(`Cannot expose input field ${key} as a CLI option.`);
  }
  return flag;
}

function describeValibotType(schema: unknown): string | undefined {
  if (schema === null || typeof schema !== "object") {
    return undefined;
  }
  const shape = schema as ValibotSchemaShape;
  if (shape.type !== undefined && WRAPPER_SCHEMA_TYPES.has(shape.type)) {
    if (shape.wrapped) {
      return describeValibotType(shape.wrapped);
    }
    return shape.type;
  }
  if (shape.type === "pipe") {
    if (shape.pipe && shape.pipe.length > 0) {
      return describeValibotType(shape.pipe[0]);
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

function deriveValibotDescription(schema: unknown): string | undefined {
  if (schema === null || typeof schema !== "object") {
    return undefined;
  }
  const description = v.getDescription(schema as never);
  if (description !== undefined) {
    return description;
  }
  const shape = schema as ValibotSchemaShape;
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

function parseOption(
  value: string | boolean,
  schema: JsonSchema,
): Result<unknown, string> {
  if (schema.type === "string") {
    return result.ok(value);
  }
  if (schema.type === "boolean") {
    if (value === true || value === "true") {
      return result.ok(true);
    }
    if (value === false || value === "false") {
      return result.ok(false);
    }
    return result.error("expected true or false.");
  }
  if (schema.type === "number" || schema.type === "integer") {
    if (
      typeof value !== "string" ||
      value.trim() === "" ||
      !Number.isFinite(Number(value))
    ) {
      return result.error("expected a number.");
    }
    return result.ok(Number(value));
  }
  try {
    return result.ok(JSON.parse(String(value)));
  } catch {
    return result.error("expected a JSON value.");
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
  valibotSchema: unknown,
): OptionInfo {
  const flag = toFlag(key);
  const valibotDescription = deriveValibotDescription(valibotSchema);
  let description = property.description;
  if (description === undefined) {
    description = valibotDescription;
  }
  const valibotDefault = v.getDefault(valibotSchema as never);
  let defaultValue = property.default;
  if (defaultValue === undefined && valibotDefault !== undefined) {
    defaultValue = valibotDefault;
  }
  const valibotType = describeValibotType(valibotSchema);
  let type = valibotType;
  if (type === undefined) {
    if (Array.isArray(property.type)) {
      type = property.type.join("|");
    } else {
      type = property.type;
    }
  }
  return {
    key,
    flag,
    usage: `--${flag} ${formatOptionValue(property)}`,
    description,
    required,
    defaultValue,
    type,
    schema: property,
  };
}

function createLayerInfo(
  serviceName: string,
  layerName: string,
  layer: Layer,
): LayerInfo {
  const inputSchema = layer[layerSchemas].input;
  const schema = toJsonSchema(inputSchema, {
    target: "draft-2020-12",
    typeMode: "input",
    errorMode: "ignore",
  }) as JsonSchema;
  if (schema.type !== "object" || !schema.properties) {
    throw new Error(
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
    const option = createOptionInfo(
      key,
      property,
      schema.required?.includes(key) ?? false,
      valibotEntries[key] ?? inputSchema,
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
    let description = "";
    if (service.description) {
      description = `  ${service.description}`;
    }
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
    let description = "";
    if (layer.description) {
      description = `  ${layer.description}`;
    }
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
    if (option.type) {
      details.push(option.type);
    }
    if (option.required) {
      details.push("required");
    }
    if (option.defaultValue !== undefined) {
      details.push(`default: ${JSON.stringify(option.defaultValue)}`);
    }
    let detailsText: string | undefined;
    if (details.length > 0) {
      detailsText = `(${details.join(", ")})`;
    }
    const description = [option.description, detailsText]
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
  const executablePattern = /(?:^|[\\/])(?:node|bun)(?:\.exe)?$/;
  return executablePattern.test(value);
}

function getProgramName(path: string | undefined): string {
  if (path === undefined) {
    return "cli";
  }
  const pathSeparatorPattern = /[\\/]/;
  const scriptExtensionPattern = /\.[cm]?[jt]sx?$/;
  const parts = path.split(pathSeparatorPattern);
  const lastPart = parts[parts.length - 1];
  if (lastPart === undefined || lastPart === "") {
    return "cli";
  }
  const stripped = lastPart.replace(scriptExtensionPattern, "");
  if (stripped === "") {
    return "cli";
  }
  return stripped;
}

function isServiceArgument(
  services: Record<string, ExposedService>,
  candidate: string | undefined,
  next: string | undefined,
): candidate is string {
  if (!isKnownService(services, candidate)) {
    return false;
  }
  if (next === undefined) {
    return true;
  }
  if (next.startsWith("-")) {
    return true;
  }
  return isKnownLayer(services, candidate, next);
}

function resolveArguments(
  argv: string[],
  services: Record<string, ExposedService>,
): { args: string[]; programName: string } {
  if (argv.length === 0) {
    return { args: [], programName: "cli" };
  }
  const [executable, script] = argv;
  if (looksLikeExecutable(executable)) {
    return { args: argv.slice(2), programName: getProgramName(script) };
  }
  const maxIndex = Math.min(argv.length, 3);
  for (let index = 0; index < maxIndex; index++) {
    const candidate = argv[index];
    const next = argv[index + 1];
    const isService = isServiceArgument(services, candidate, next);
    if (isService) {
      if (index > 0) {
        const previous = argv[index - 1];
        return {
          args: argv.slice(index),
          programName: getProgramName(previous),
        };
      }
      return { args: argv.slice(index), programName: "cli" };
    }
  }
  const [first] = argv;
  if (first?.startsWith("-") || first === "help") {
    return { args: argv, programName: "cli" };
  }
  if (argv.length >= 2 && first !== undefined && !first.startsWith("-")) {
    return { args: argv.slice(1), programName: first };
  }
  return { args: argv, programName: "cli" };
}

function findOption(layer: LayerInfo, flag: string): OptionInfo | undefined {
  return layer.options.find(function (option) {
    return option.flag === flag;
  });
}

function parseLayerInput(
  layer: LayerInfo,
  args: string[],
): Result<ParsedOption[], string> {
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
      return result.error(`unexpected argument '${token}'`);
    }
    if (token === "--") {
      stopOptions = true;
      continue;
    }
    if (isHelpFlag(token)) {
      return result.ok([]);
    }
    if (!token.startsWith("-")) {
      return result.error(`unexpected argument '${token}'`);
    }
    if (!token.startsWith("--")) {
      return result.error(`unknown option '${token}'`);
    }
    const equalsIndex = token.indexOf("=");
    let name = token.slice(2);
    let inlineValue: string | undefined;
    if (equalsIndex !== -1) {
      name = token.slice(2, equalsIndex);
      inlineValue = token.slice(equalsIndex + 1);
    }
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
      return result.error(`unknown option '${token}'`);
    }
    let value: string | boolean;
    if (option.schema.type === "boolean") {
      if (negated) {
        if (inlineValue !== undefined) {
          return result.error(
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
        return result.error(`option '--${option.flag}' argument missing`);
      }
      if (next.startsWith("--") && findOption(layer, next.slice(2))) {
        return result.error(`option '--${option.flag}' argument missing`);
      }
      index++;
      value = next;
    }
    const [parsedValue, parseError] = parseOption(value, option.schema);
    if (parseError !== null) {
      return result.error(
        `invalid value for '--${option.flag}': ${parseError}`,
      );
    }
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
  }
  for (const option of layer.options) {
    if (option.required && !provided.has(option.key)) {
      return result.error(`required option '${option.usage}' not specified`);
    }
  }
  return result.ok(parsed);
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

function printHelp(text: string): void {
  console.log(text);
  process.exit(0);
}

function printFailure(message: string): void {
  console.error(`error: ${message}`);
  process.exit(1);
}

function toErrorMessage(error: unknown): string {
  if (typeof error === "string") {
    return error;
  }
  return JSON.stringify(error);
}

function isCLIServiceFailure(error: unknown): error is CLIServiceFailure {
  if (error === null || typeof error !== "object" || !("kind" in error)) {
    return false;
  }
  return error.kind === "cli" || error.kind === "execution";
}

function createCLIService(
  services: Record<string, ExposedService>,
  serviceInfos: ServiceInfo[],
  execute: (
    serviceName: string,
    layerName: string,
    layer: Layer,
    input: Record<string, unknown>,
  ) => Promise<ExposedResult<unknown, unknown>>,
) {
  return createService()(function ({ layer, result: serviceResult }) {
    const resolve = layer({
      input: v.object({
        argv: v.array(v.string()),
      }),
    })(function ({ argv }) {
      const resolved = resolveArguments(argv, services);
      return serviceResult.ok(resolved);
    });

    const findService = layer({
      input: v.object({
        name: v.string(),
      }),
    })(function ({ name }) {
      const service = serviceInfos.find(function (serviceInfo) {
        return serviceInfo.name === name;
      });
      if (!service) {
        return serviceResult.error(`unknown command '${name}'`);
      }
      return serviceResult.ok(service);
    });

    const findLayer = layer({
      input: v.object({
        serviceName: v.string(),
        layerName: v.string(),
      }),
    })(async function ({ serviceName, layerName }) {
      const [service, serviceError] = await findService({ name: serviceName });
      if (serviceError !== null || service === null) {
        return serviceResult.error(toErrorMessage(serviceError));
      }
      const layerInfo = service.layers.find(function (info) {
        return info.name === layerName;
      });
      if (!layerInfo) {
        return serviceResult.error(`unknown command '${layerName}'`);
      }
      return serviceResult.ok({ service, layer: layerInfo });
    });

    const help = layer({
      input: v.object({
        programName: v.string(),
        serviceName: v.optional(v.string()),
        layerName: v.optional(v.string()),
      }),
    })(async function ({ programName, serviceName, layerName }) {
      if (serviceName === undefined) {
        return serviceResult.ok(createRootHelp(programName, serviceInfos));
      }
      const [service, serviceError] = await findService({ name: serviceName });
      if (serviceError !== null || service === null) {
        return serviceResult.error(toErrorMessage(serviceError));
      }
      if (layerName === undefined) {
        return serviceResult.ok(createServiceHelp(programName, service));
      }
      const [found, layerError] = await findLayer({ serviceName, layerName });
      if (layerError !== null || found === null) {
        return serviceResult.error(toErrorMessage(layerError));
      }
      return serviceResult.ok(
        createLayerHelp(programName, found.service, found.layer),
      );
    });

    const helpOutcome = layer({
      input: v.object({
        programName: v.string(),
        serviceName: v.optional(v.string()),
        layerName: v.optional(v.string()),
      }),
    })(async function ({
      programName,
      serviceName,
      layerName,
    }): Promise<Result<CLIServiceOutcome, unknown>> {
      const [text, helpError] = await help({
        programName,
        serviceName,
        layerName,
      });
      if (helpError !== null || text === null) {
        return serviceResult.error({
          kind: "cli",
          message: toErrorMessage(helpError),
        });
      }
      return serviceResult.ok({ kind: "help", text });
    });

    const parseInput = layer({
      input: v.object({
        serviceName: v.string(),
        layerName: v.string(),
        args: v.array(v.string()),
      }),
    })(async function ({ serviceName, layerName, args }) {
      const [found, findError] = await findLayer({ serviceName, layerName });
      if (findError !== null || found === null) {
        return serviceResult.error(toErrorMessage(findError));
      }
      const [parsed, parseError] = parseLayerInput(found.layer, args);
      if (parseError !== null) {
        return serviceResult.error(parseError);
      }
      const input: Record<string, unknown> = {};
      for (const item of parsed) {
        input[item.key] = item.value;
      }
      return serviceResult.ok(input);
    });

    const run = layer({
      input: v.object({
        argv: v.array(v.string()),
      }),
    })(async function ({ argv }): Promise<Result<CLIServiceOutcome, unknown>> {
      const [resolved, resolveError] = await resolve({ argv });
      if (resolveError !== null || resolved === null) {
        return serviceResult.error({
          kind: "cli",
          message: toErrorMessage(resolveError),
        });
      }
      const { args, programName } = resolved;
      const first = args[0];
      if (first === undefined || first === "--help" || first === "-h") {
        return await helpOutcome({ programName });
      }
      if (first === "help") {
        const serviceName = args[1];
        if (serviceName === undefined) {
          return await helpOutcome({ programName });
        }
        const layerName = args[2];
        return await helpOutcome({ programName, serviceName, layerName });
      }
      const serviceName = first;
      if (serviceName.startsWith("-")) {
        return serviceResult.error({
          kind: "cli",
          message: `unknown option '${serviceName}'`,
        });
      }
      if (!isKnownService(services, serviceName)) {
        return serviceResult.error({
          kind: "cli",
          message: `unknown command '${serviceName}'`,
        });
      }
      if (args.length === 1 || isHelpFlag(args[1] ?? "")) {
        return await helpOutcome({ programName, serviceName });
      }
      if (args[1] === "help") {
        const layerName = args[2];
        if (layerName === undefined) {
          return await helpOutcome({ programName, serviceName });
        }
        return await helpOutcome({ programName, serviceName, layerName });
      }
      const layerName = args[1] ?? "";
      if (!isKnownLayer(services, serviceName, layerName)) {
        return serviceResult.error({
          kind: "cli",
          message: `unknown command '${layerName}'`,
        });
      }
      const [found, findError] = await findLayer({ serviceName, layerName });
      if (findError !== null || found === null) {
        return serviceResult.error({
          kind: "cli",
          message: toErrorMessage(findError),
        });
      }
      const rest = args.slice(2);
      if (containsHelpFlag(rest)) {
        return await helpOutcome({ programName, serviceName, layerName });
      }
      const [input, inputError] = await parseInput({
        serviceName,
        layerName,
        args: rest,
      });
      if (inputError !== null || input === null) {
        return serviceResult.error({
          kind: "cli",
          message: toErrorMessage(inputError),
        });
      }
      const [value, error] = await execute(
        serviceName,
        layerName,
        found.layer.layer,
        input,
      );
      if (error !== null) {
        return serviceResult.error({ kind: "execution", error: error.error });
      }
      return serviceResult.ok({ kind: "output", value });
    });

    return {
      resolve,
      findService,
      findLayer,
      help,
      helpOutcome,
      parseInput,
      run,
    };
  });
}

function createRuntime(
  cliService: ReturnType<typeof createCLIService>,
  serviceInfos: ServiceInfo[],
): CLIRuntime {
  const runtimeUtility = createUtility(
    v.object({
      argv: v.array(v.string()),
    }),
    {
      services: { cliService },
    },
  )(async function ({ argv }, { services }) {
    return await services.cliService.run({ argv });
  });

  const cliRuntime: CLIRuntime = {
    parseAsync: async function (argv: string[] = process.argv) {
      const [outcome, error] = await runtimeUtility({ argv });
      if (error !== null || outcome === null) {
        if (isCLIServiceFailure(error)) {
          if (error.kind === "cli") {
            printFailure(error.message);
          } else {
            console.error(JSON.stringify(error.error));
            process.exit(1);
          }
          return cliRuntime;
        }
        printFailure(toErrorMessage(error));
        return cliRuntime;
      }
      if (outcome.kind === "help") {
        printHelp(outcome.text);
        return cliRuntime;
      }
      console.log(JSON.stringify(outcome.value));
      return cliRuntime;
    },
    parse: function (argv: string[] = process.argv) {
      void cliRuntime.parseAsync(argv);
      return cliRuntime;
    },
    helpInformation: function () {
      return createRootHelp("cli", serviceInfos);
    },
  };
  return cliRuntime;
}

function createCLIRuntime(
  services: Record<string, ExposedService>,
  execute: (
    serviceName: string,
    layerName: string,
    layer: Layer,
    input: Record<string, unknown>,
  ) => Promise<ExposedResult<unknown, unknown>>,
): CLIRuntime {
  const serviceInfos = createServiceInfos(services);
  const cliService = createCLIService(services, serviceInfos, execute);
  return createRuntime(cliService, serviceInfos);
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
  return createCLIRuntime(services, execute);
}
