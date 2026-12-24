import * as v from "valibot";
import { exposedResult, type ExposedResult } from "./exposedResult";
import type { ObjectSchema } from "./objectSchema";
import {
  executeMiddleware,
  type MiddlewareArguments,
  type MiddlewareContext,
  type MiddlewareError,
  type MiddlewareFactory,
} from "./middleware";
import type { Result } from "./result";

type Utility = (...args: never[]) => Promise<Result<unknown, unknown>>;

export const layerSchemas = Symbol("layerSchemas");
export const serviceDependencies = Symbol("serviceDependencies");

export function createExposedService<
  U extends Record<string, Utility> = Record<string, never>,
  Repositories extends Record<string, unknown> = Record<string, never>,
  Loggers extends Record<string, unknown> = Record<string, never>,
  M extends readonly MiddlewareFactory<{ status: number; error: unknown }>[] =
    [],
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

  function layer<I extends ObjectSchema, O extends ObjectSchema>({
    input,
    output,
  }: {
    input: I;
    output: O;
  }) {
    function defineLayer<R extends ExposedResult<v.InferInput<O>, unknown>>(
      execute: (
        input: v.InferOutput<I>,
        dependencies: {
          utilities: U;
          repositories: Repositories;
          loggers: Loggers;
          context: MiddlewareContext<M>;
        },
      ) => R | Promise<R>,
    ) {
      async function executeLayer(
        value: v.InferInput<I>,
        ...args: MiddlewareArguments<M>
      ): Promise<
        ExposedResult<
          v.InferOutput<O>,
          | (R extends ExposedResult<unknown, infer E> ? E : never)
          | v.InferIssue<I>[]
          | v.InferIssue<O>[]
          | (MiddlewareError<M> extends { error: infer E } ? E : never)
        >
      > {
        const [context] = args;
        const middlewareResult = await executeMiddleware(
          serviceMiddleware,
          context,
        );
        if (middlewareResult[1] !== null) {
          const error = middlewareResult[1];
          if (
            typeof error !== "object" ||
            !("status" in error) ||
            typeof error.status !== "number" ||
            !("error" in error)
          ) {
            throw new TypeError(
              "Exposed middleware must return a status-bearing error",
            );
          }
          return middlewareResult as ExposedResult<
            never,
            MiddlewareError<M> extends { error: infer E } ? E : never
          >;
        }
        const parsed = v.safeParse(input, value);
        if (!parsed.success) {
          return exposedResult.badRequest(parsed.issues);
        }
        const result = await execute(parsed.output, {
          utilities: serviceUtilities,
          repositories: serviceRepositories,
          loggers: serviceLoggers,
          context: context as MiddlewareContext<M>,
        });
        const [outputValue, error] = result;
        if (error !== null) {
          return result as ExposedResult<
            never,
            R extends ExposedResult<unknown, infer E> ? E : never
          >;
        }
        const parsedOutput = v.safeParse(output, outputValue);
        if (!parsedOutput.success) {
          return exposedResult.internalServerError(parsedOutput.issues);
        }
        return exposedResult.ok(parsedOutput.output);
      }
      const layer = executeLayer as typeof executeLayer & {
        [layerSchemas]: { input: I; output: O };
      };
      layer[layerSchemas] = { input, output };
      return layer;
    }
    return defineLayer;
  }

  function defineService<
    H extends Record<string, (...args: never[]) => unknown>,
  >(
    defineLayers: (helpers: {
      layer: typeof layer;
      result: typeof exposedResult;
      loggers: Loggers;
    }) => H,
  ): H {
    const service = {
      ...defineLayers({
        layer,
        result: exposedResult,
        loggers: serviceLoggers,
      }),
    } as H & {
      [serviceDependencies]: { utilities: U; repositories: Repositories };
    };
    service[serviceDependencies] = {
      utilities: serviceUtilities,
      repositories: serviceRepositories,
    };
    return service;
  }
  return defineService;
}
