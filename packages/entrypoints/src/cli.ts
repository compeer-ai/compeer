import type { EntrypointOptions } from "@compeer-ai/core/context";
import { documentation as documentationSymbol } from "@compeer-ai/core/documentation";
import type { ExposedResult } from "@compeer-ai/core/exposed-result";
import type { ExposedService, Layer } from "./cli/types";
import { cliArgsService } from "./cli/services/cliArgsService";
import { cliHelpersService } from "./cli/services/cliHelpersService";
import { cliSchemaService } from "./cli/services/cliSchemaService";

type ExecuteLayer = (
  serviceName: string,
  layerName: string,
  layer: Layer,
  input: Record<string, unknown>,
) => Promise<ExposedResult<unknown, unknown>>;

export type CLIRuntime = {
  parseAsync: (argv?: string[]) => Promise<CLIRuntime>;
  parse: (argv?: string[]) => CLIRuntime;
  helpInformation: () => string;
};

type CLIRunResult =
  | { kind: "help"; text: string }
  | { kind: "output"; value: unknown }
  | { kind: "error"; message: string }
  | { kind: "executionError"; error: unknown };

function createRuntime(
  services: Record<string, ExposedService>,
  execute: ExecuteLayer,
): CLIRuntime {
  function createRootHelp(): string {
    const entries = Object.entries(services);
    const width = Math.max(
      "help [command]".length,
      ...entries.map(function ([name]) {
        return name.length;
      }),
    );
    const lines = ["Usage: cli <service> <command> [options]", "", "Commands:"];
    for (const [name, service] of entries) {
      const description = service[documentationSymbol];
      const descriptionText = description ? `  ${description}` : "";
      lines.push(`  ${name.padEnd(width)}${descriptionText}`.trimEnd());
    }
    lines.push(`  ${"help [command]".padEnd(width)}  display help for command`);
    lines.push("", "Options:", "  -h, --help  display help for command");
    return lines.join("\n");
  }

  const rootHelpInformation = createRootHelp();

  function printHelp(text: string): void {
    console.log(text);
    process.exit(0);
  }

  function printFailure(message: string): void {
    console.error(`error: ${message}`);
    process.exit(1);
  }

  function printExecutionFailure(error: unknown): void {
    console.error(JSON.stringify(error));
    process.exit(1);
  }

  async function runCLI(argv: string[]): Promise<CLIRunResult> {
    function toError(message: string): CLIRunResult {
      return { kind: "error", message };
    }

    const [serviceInfos, serviceInfosError] =
      await cliSchemaService.createServiceInfos({ services });
    if (serviceInfosError !== null) {
      return toError(serviceInfosError);
    }
    if (serviceInfos === null) {
      return toError("failed to create service infos");
    }

    const [resolved, resolveError] = await cliArgsService.resolveArguments({
      argv,
      services,
    });
    if (resolveError !== null) {
      return toError(resolveError);
    }
    if (resolved === null) {
      return toError("failed to resolve arguments");
    }
    const { args, programName } = resolved;

    async function help(
      serviceName?: string,
      layerName?: string,
    ): Promise<CLIRunResult> {
      const [text, helpError] = await cliHelpersService.createHelp({
        programName,
        serviceName,
        layerName,
        serviceInfos,
      });
      if (helpError !== null) {
        return toError(helpError);
      }
      if (text === null) {
        return toError("failed to create help");
      }
      return { kind: "help", text };
    }

    const first = args[0];
    if (first === undefined) {
      return await help();
    }
    const [firstIsHelp] = await cliArgsService.isHelpFlag({ value: first });
    if (firstIsHelp === true) {
      return await help();
    }
    if (first === "help") {
      return await help(args[1], args[2]);
    }
    const serviceName = first;
    if (serviceName.startsWith("-")) {
      return { kind: "error", message: `unknown option '${serviceName}'` };
    }
    const [, serviceError] = await cliHelpersService.findService({
      name: serviceName,
      serviceInfos,
    });
    if (serviceError !== null) {
      return toError(serviceError);
    }
    if (args.length === 1) {
      return await help(serviceName);
    }
    const [secondIsHelp] = await cliArgsService.isHelpFlag({
      value: args[1] ?? "",
    });
    if (secondIsHelp === true) {
      return await help(serviceName);
    }
    if (args[1] === "help") {
      return await help(serviceName, args[2]);
    }
    const layerName = args[1] ?? "";
    const [found, findError] = await cliHelpersService.findLayer({
      serviceName,
      layerName,
      serviceInfos,
    });
    if (findError !== null) {
      return toError(findError);
    }
    if (found === null) {
      return toError("failed to find layer");
    }
    const rest = args.slice(2);
    const [restHasHelp] = await cliArgsService.containsHelpFlag({
      args: rest,
    });
    if (restHasHelp === true) {
      return await help(serviceName, layerName);
    }
    const [input, inputError] = await cliHelpersService.parseLayerInput({
      serviceName,
      layerName,
      args: rest,
      serviceInfos,
    });
    if (inputError !== null) {
      return toError(inputError);
    }
    if (input === null) {
      return toError("failed to parse layer input");
    }
    const [value, error] = await execute(
      serviceName,
      layerName,
      found.layer.layer,
      input,
    );
    if (error !== null) {
      return { kind: "executionError", error: error.error };
    }
    return { kind: "output", value };
  }

  const cliRuntime: CLIRuntime = {
    parseAsync: async function (argv: string[] = process.argv) {
      const runResult = await runCLI(argv);
      if (runResult.kind === "help") {
        printHelp(runResult.text);
        return cliRuntime;
      }
      if (runResult.kind === "output") {
        console.log(JSON.stringify(runResult.value));
        return cliRuntime;
      }
      if (runResult.kind === "error") {
        printFailure(runResult.message);
        return cliRuntime;
      }
      printExecutionFailure(runResult.error);
      return cliRuntime;
    },
    parse: function (argv: string[] = process.argv) {
      void cliRuntime.parseAsync(argv);
      return cliRuntime;
    },
    helpInformation: function () {
      return rootHelpInformation;
    },
  };
  return cliRuntime;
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
  execute: ExecuteLayer,
) {
  return createRuntime(services, execute);
}
