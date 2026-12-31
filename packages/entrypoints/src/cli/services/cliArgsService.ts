import { createService } from "@compeer-ai/core/service";
import * as v from "valibot";
import type { ExposedService } from "../types";

export const cliArgsService = createService()(function ({ layer, result }) {
  const interpreterExecutablePattern = /(?:^|[\\/])(?:node|bun)(?:\.exe)?$/;

  const resolveProgramName = layer({
    input: v.object({ path: v.optional(v.string()) }),
  })(function ({ path }) {
    if (path === undefined) {
      return result.ok("cli");
    }
    const parts = path.split(/[\\/]/);
    const lastPart = parts[parts.length - 1];
    if (lastPart === undefined || lastPart === "") {
      return result.ok("cli");
    }
    const stripped = lastPart.replace(/\.[cm]?[jt]sx?$/, "");
    if (stripped === "") {
      return result.ok("cli");
    }
    return result.ok(stripped);
  });
  return {
    resolveArguments: layer({
      input: v.object({ argv: v.array(v.string()), services: v.unknown() }),
    })(function ({ argv, services }) {
      const exposedServices = services as Record<string, ExposedService>;
      if (argv.length === 0) {
        return result.ok({ args: [], programName: "cli" });
      }
      const [executable, script] = argv;
      if (
        executable !== undefined &&
        interpreterExecutablePattern.test(executable)
      ) {
        const [programName, programNameError] = resolveProgramName({
          path: script,
        });
        if (programNameError !== null) {
          return result.error(programNameError);
        }
        if (programName === null) {
          return result.error("failed to resolve program name");
        }
        return result.ok({
          args: argv.slice(2),
          programName,
        });
      }
      const maxIndex = Math.min(argv.length, 3);
      for (let index = 0; index < maxIndex; index++) {
        const candidate = argv[index];
        const next = argv[index + 1];
        const isServiceName =
          candidate !== undefined && Object.hasOwn(exposedServices, candidate);
        const hasServiceArgument =
          next === undefined ||
          next.startsWith("-") ||
          (candidate !== undefined &&
            Object.hasOwn(exposedServices[candidate] ?? {}, next));
        const isService = isServiceName && hasServiceArgument;
        if (isService) {
          if (index > 0) {
            const previous = argv[index - 1];
            const [programName, programNameError] = resolveProgramName({
              path: previous,
            });
            if (programNameError !== null) {
              return result.error(programNameError);
            }
            if (programName === null) {
              return result.error("failed to resolve program name");
            }
            return result.ok({
              args: argv.slice(index),
              programName,
            });
          }
          return result.ok({
            args: argv.slice(index),
            programName: "cli",
          });
        }
      }
      const [first] = argv;
      if (first?.startsWith("-") || first === "help") {
        return result.ok({ args: argv, programName: "cli" });
      }
      if (argv.length >= 2 && first !== undefined && !first.startsWith("-")) {
        return result.ok({ args: argv.slice(1), programName: first });
      }
      return result.ok({ args: argv, programName: "cli" });
    }),
    isHelpFlag: layer({
      input: v.object({ value: v.string() }),
    })(function ({ value }) {
      return result.ok(value === "--help" || value === "-h");
    }),
    containsHelpFlag: layer({
      input: v.object({ args: v.array(v.string()) }),
    })(function ({ args }) {
      for (const arg of args) {
        if (arg === "--") {
          return result.ok(false);
        }
        if (arg === "--help" || arg === "-h") {
          return result.ok(true);
        }
      }
      return result.ok(false);
    }),
  };
});
