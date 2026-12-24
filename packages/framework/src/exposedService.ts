import * as v from "valibot";
import { exposedResult, type ExposedResult } from "./exposedResult";
import type { ObjectSchema } from "./objectSchema";
import type { Result } from "./result";

type Utility = (...args: never[]) => Promise<Result<unknown, unknown>>;

export const layerSchemas = Symbol("layerSchemas");
export const serviceDependencies = Symbol("serviceDependencies");

export function createExposedService<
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
        },
      ) => R | Promise<R>,
    ) {
      async function executeLayer(
        value: v.InferInput<I>,
      ): Promise<
        ExposedResult<
          v.InferOutput<O>,
          | (R extends ExposedResult<unknown, infer E> ? E : never)
          | v.InferIssue<I>[]
          | v.InferIssue<O>[]
        >
      > {
        const parsed = v.safeParse(input, value);
        if (!parsed.success) {
          return exposedResult.badRequest(parsed.issues);
        }
        const result = await execute(parsed.output, {
          utilities: serviceUtilities,
          repositories: serviceRepositories,
          loggers: serviceLoggers,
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
