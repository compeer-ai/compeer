import * as v from "valibot";
import type { ObjectSchema } from "./objectSchema";
import {
  executeMiddleware,
  type MiddlewareArguments,
  type MiddlewareContext,
  type MiddlewareError,
  type MiddlewareFactory,
} from "./middleware";
import { result, type Result } from "./result";

type Utility = (...args: never[]) => Promise<Result<unknown, unknown>>;

export function createService<
  U extends Record<string, Utility> = Record<string, never>,
  Repositories extends Record<string, unknown> = Record<string, never>,
  Loggers extends Record<string, unknown> = Record<string, never>,
  M extends readonly MiddlewareFactory[] = [],
>({
  utilities,
  repositories,
  loggers,
  middleware,
}: {
  utilities?: U;
  repositories?: Repositories;
  loggers?: Loggers;
  middleware?: M;
} = {}) {
  const serviceUtilities = utilities ?? ({} as U);
  const serviceRepositories = repositories ?? ({} as Repositories);
  const serviceLoggers = loggers ?? ({} as Loggers);
  const serviceMiddleware = middleware ?? ([] as unknown as M);

  function layer<T extends ObjectSchema>({ input: inputSchema }: { input: T }) {
    function defineLayer<R extends Result<unknown, unknown>>(
      execute: (
        input: v.InferOutput<T>,
        dependencies: {
          utilities: U;
          repositories: typeof serviceRepositories;
          loggers: Loggers;
          context: MiddlewareContext<M>;
        },
      ) => R | Promise<R>,
    ) {
      async function executeLayer(
        input: v.InferInput<T>,
        ...args: MiddlewareArguments<M>
      ): Promise<R | Result<never, v.InferIssue<T>[] | MiddlewareError<M>>> {
        const [context] = args;
        const middlewareResult = await executeMiddleware(
          serviceMiddleware,
          context,
        );
        const [, middlewareError] = middlewareResult;
        if (middlewareError !== null) {
          return middlewareResult as Result<never, MiddlewareError<M>>;
        }
        const parsed = v.safeParse(inputSchema, input);
        if (!parsed.success) {
          return result.error(parsed.issues);
        }
        return execute(parsed.output, {
          utilities: serviceUtilities,
          repositories: serviceRepositories,
          loggers: serviceLoggers,
          context: context as MiddlewareContext<M>,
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
