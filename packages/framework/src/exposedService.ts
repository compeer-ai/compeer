import * as v from "valibot";
import { exposedResult, type ExposedResult } from "./exposedResult";
import type { ObjectSchema } from "./objectSchema";
import {
  executeMiddleware,
  type MiddlewareError,
  type MiddlewareFactory,
} from "./middleware";
import type {
  InferredServiceContext,
  ServiceContextArguments,
} from "./context";
import type { Result } from "./result";
import {
  bindDependencies,
  bindRepositories,
  bindService,
  type BoundDependencies,
  type BoundRepositories,
  type BoundServiceMarker,
} from "./dependencies";
import { cleanup } from "./cleanup";
import { documentation as _documentation } from "./documentation";

type Utility = (...args: never[]) => Promise<Result<unknown, unknown>>;

export const layerSchemas = Symbol("layerSchemas");
export const serviceDependencies = Symbol("serviceDependencies");

export function createExposedService<
  U extends Record<string, Utility | ((context: never) => Utility)> = Record<
    string,
    never
  >,
  Repositories extends Record<string, unknown> = Record<string, never>,
  Loggers extends Record<string, unknown> = Record<string, never>,
  Services extends Record<string, unknown> = Record<string, never>,
  M extends readonly MiddlewareFactory<{ status: number; error: unknown }>[] =
    [],
>({
  utilities,
  repositories,
  loggers,
  services,
  middleware,
  documentation,
}: {
  utilities?: U;
  repositories?: Repositories;
  loggers?: Loggers;
  services?: Services;
  middleware?: M;
  documentation?: string;
} = {}) {
  const serviceUtilities = utilities ?? ({} as U);
  const serviceRepositories = repositories ?? ({} as Repositories);
  const serviceLoggers = loggers ?? ({} as Loggers);
  const serviceServices = services ?? ({} as Services);
  const serviceMiddleware = middleware ?? ([] as unknown as M);

  function layer<I extends ObjectSchema, O extends ObjectSchema>({
    input,
    output,
    documentation: layerDocumentation = documentation,
  }: {
    input: I;
    output: O;
    documentation?: string;
  }) {
    function defineLayer<R extends ExposedResult<v.InferInput<O>, unknown>>(
      execute: (
        input: v.InferOutput<I>,
        dependencies: {
          utilities: BoundDependencies<U>;
          repositories: BoundRepositories<Repositories>;
          services: BoundDependencies<Services>;
          loggers: Loggers;
          documentation: string | undefined;
          context: InferredServiceContext<M, U, Repositories, Services>;
        },
      ) => R | Promise<R>,
    ) {
      async function executeLayer(
        value: v.InferInput<I>,
        ...args: ServiceContextArguments<M, U, Repositories, Services>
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
        return cleanup(async function (defer) {
          const middlewareResult = await executeMiddleware(
            serviceMiddleware,
            context,
            defer,
          );
          const [, middlewareError] = middlewareResult;
          if (middlewareError !== null) {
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
            utilities: bindDependencies(serviceUtilities, context),
            repositories: bindRepositories(serviceRepositories, context),
            services: bindDependencies(serviceServices, context),
            loggers: serviceLoggers,
            documentation: layerDocumentation,
            context: context as InferredServiceContext<
              M,
              U,
              Repositories,
              Services
            >,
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
        });
      }
      const layer = executeLayer as typeof executeLayer & {
        [layerSchemas]: { input: I; output: O };
        [_documentation]: string | undefined;
      };
      layer[layerSchemas] = { input, output };
      layer[_documentation] = layerDocumentation;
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
      documentation: string | undefined;
    }) => H,
  ): H & BoundServiceMarker {
    const service = {
      ...defineLayers({
        layer,
        result: exposedResult,
        loggers: serviceLoggers,
        documentation,
      }),
      [_documentation]: documentation,
      [serviceDependencies]: {
        utilities: serviceUtilities,
        repositories: serviceRepositories,
      },
    };
    return bindService(service);
  }
  return defineService;
}
