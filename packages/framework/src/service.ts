import * as v from "valibot";
import type { ObjectSchema } from "./objectSchema";
import { result, type Result } from "./result";

type Utility = (...args: never[]) => Promise<Result<unknown, unknown>>;

export function createService<
  U extends Record<string, Utility> = Record<string, never>,
  Repositories extends Record<string, unknown> = Record<string, never>,
  Loggers extends Record<string, unknown> = Record<string, never>,
>({
  utilities,
  repositories,
  loggers,
}: { utilities?: U; repositories?: Repositories; loggers?: Loggers } = {}) {
  const serviceUtilities = utilities ?? ({} as U);
  const serviceRepositories = repositories ?? ({} as Repositories);
  const serviceLoggers = loggers ?? ({} as Loggers);

  function layer<T extends ObjectSchema>({ input: inputSchema }: { input: T }) {
    function defineLayer<R extends Result<unknown, unknown>>(
      execute: (
        input: v.InferOutput<T>,
        dependencies: {
          utilities: U;
          repositories: typeof serviceRepositories;
          loggers: Loggers;
        },
      ) => R | Promise<R>,
    ) {
      async function executeLayer(
        input: v.InferInput<T>,
      ): Promise<R | Result<never, v.InferIssue<T>[]>> {
        const parsed = v.safeParse(inputSchema, input);
        if (!parsed.success) {
          return result.error(parsed.issues);
        }
        return execute(parsed.output, {
          utilities: serviceUtilities,
          repositories: serviceRepositories,
          loggers: serviceLoggers,
        });
      }
      return executeLayer;
    }
    return defineLayer;
  }

  function defineService<
    H extends Record<string, (...args: never[]) => unknown>,
  >(
    defineLayers: (helpers: {
      layer: typeof layer;
      result: typeof result;
      repositories: Repositories;
      loggers: Loggers;
    }) => H,
  ): H {
    return {
      ...defineLayers({
        layer,
        result,
        repositories: serviceRepositories,
        loggers: serviceLoggers,
      }),
    };
  }
  return defineService;
}

export const Service = createService;
