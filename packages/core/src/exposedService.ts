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
import { result, type Result } from "./result";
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
import { formatIssues } from "./issues";
import {
  cache as resolveCache,
  cacheKeyFromInput,
  type CacheOption,
} from "./cache";
import {
  serviceInterfaceLayers,
  type ServiceInterface,
  type ServiceInterfaceLayer,
  type MissingServiceInterfaceLayers,
} from "./serviceInterface";

type Utility = (...args: never[]) => Promise<Result<unknown, unknown>>;

type ExposedServiceDependencies<
  U,
  Repositories,
  Loggers,
  Services,
  M extends readonly MiddlewareFactory<{ status: number; error: unknown }>[],
> = {
  utilities: BoundDependencies<U>;
  repositories: BoundRepositories<Repositories>;
  services: BoundDependencies<Services>;
  loggers: Loggers;
  documentation: string | undefined;
  context: InferredServiceContext<M, U, Repositories, Services>;
};

type ExposedLayerFunction<
  I extends ObjectSchema,
  O extends ObjectSchema,
  R extends ExposedResult<v.InferInput<O>, unknown>,
  M extends readonly MiddlewareFactory<{ status: number; error: unknown }>[],
  U,
  Repositories,
  Services,
  Cached extends boolean,
> = ((
  value: v.InferInput<I>,
  ...args: ServiceContextArguments<M, U, Repositories, Services>
) => Promise<
  ExposedResult<
    v.InferOutput<O>,
    | (R extends ExposedResult<unknown, infer E> ? E : never)
    | string
    | (MiddlewareError<M> extends { error: infer E } ? E : never)
  >
>) &
  (Cached extends true
    ? {
        invalidate: (
          input: v.InferInput<I>,
          context?: unknown,
        ) => Promise<Result<void, unknown>>;
      }
    : {});

type ExposedServiceInterfaceImplementLayer<
  L,
  Dependencies,
  M extends readonly MiddlewareFactory<{ status: number; error: unknown }>[],
  U,
  Repositories,
  Services,
  Cached extends boolean,
> =
  L extends ServiceInterfaceLayer<infer Input, infer Output>
    ? Output extends ObjectSchema
      ? <R extends ExposedResult<v.InferInput<Output>, unknown>>(
          handler: (
            input: v.InferOutput<Input>,
            dependencies: Dependencies,
          ) => R | Promise<R>,
        ) => ExposedLayerFunction<
          Input,
          Output,
          R,
          M,
          U,
          Repositories,
          Services,
          Cached
        >
      : never
    : never;

type ExposedImplementedService<
  I extends ServiceInterface,
  Dependencies,
  M extends readonly MiddlewareFactory<{ status: number; error: unknown }>[],
  U,
  Repositories,
  Services,
  Cached extends boolean,
> = {
  [K in Extract<keyof I, string>]: ExposedServiceInterfaceImplementLayer<
    I[K],
    Dependencies,
    M,
    U,
    Repositories,
    Services,
    Cached
  >;
};

export const layerSchemas = Symbol.for("@compeer-ai/core/layerSchemas");
export const serviceDependencies = Symbol.for(
  "@compeer-ai/core/serviceDependencies",
);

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
  Cache extends CacheOption | undefined = undefined,
  Definition extends ServiceInterface | undefined = undefined,
>({
  utilities,
  repositories,
  loggers,
  services,
  middleware,
  documentation,
  cache: serviceCache,
  implements: serviceInterface,
}: {
  utilities?: U;
  repositories?: Repositories;
  loggers?: Loggers;
  services?: Services;
  middleware?: M;
  documentation?: string;
  cache?: Cache;
  implements?: Definition;
} = {}) {
  const serviceUtilities = utilities ?? ({} as U);
  const serviceRepositories = repositories ?? ({} as Repositories);
  const serviceLoggers = loggers ?? ({} as Loggers);
  const serviceServices = services ?? ({} as Services);
  const serviceMiddleware = middleware ?? ([] as unknown as M);
  type ServiceInterfaceCached = Cache extends undefined ? false : true;

  function layer<
    I extends ObjectSchema,
    O extends ObjectSchema,
    LayerCache extends boolean = true,
  >({
    input,
    output,
    documentation: layerDocumentation = documentation,
    cache: layerCache = true as LayerCache,
  }: {
    input: I;
    output: O;
    documentation?: string;
    cache?: LayerCache;
  }) {
    const isCachedWired = serviceCache !== undefined && layerCache !== false;
    type Cached = Cache extends undefined
      ? false
      : LayerCache extends false
        ? false
        : true;

    function createDependencies(
      context: unknown,
    ): ExposedServiceDependencies<U, Repositories, Loggers, Services, M> {
      return {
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
      };
    }

    function defineLayer<R extends ExposedResult<v.InferInput<O>, unknown>>(
      execute: (
        input: v.InferOutput<I>,
        dependencies: ExposedServiceDependencies<
          U,
          Repositories,
          Loggers,
          Services,
          M
        >,
      ) => R | Promise<R>,
    ): ExposedLayerFunction<I, O, R, M, U, Repositories, Services, Cached> & {
      [layerSchemas]: { input: I; output: O };
      [_documentation]: string | undefined;
    } {
      async function executeLayer(
        value: v.InferInput<I>,
        ...args: ServiceContextArguments<M, U, Repositories, Services>
      ): Promise<
        ExposedResult<
          v.InferOutput<O>,
          | (R extends ExposedResult<unknown, infer E> ? E : never)
          | string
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
            return exposedResult.badRequest(formatIssues(parsed.issues));
          }
          let cache: ReturnType<typeof resolveCache> | undefined;
          if (isCachedWired) {
            cache = resolveCache(serviceCache, context);
          }
          let cacheKey: string | undefined;
          if (cache !== undefined) {
            cacheKey = cacheKeyFromInput(parsed.output);
            try {
              const [cached, cacheError] = await cache.get(
                { key: cacheKey },
                context,
              );
              if (cacheError === null && cached !== null && cached.hit) {
                return exposedResult.ok(cached.value as v.InferOutput<O>);
              }
            } catch {}
          }
          const [outputValue, error] = await execute(
            parsed.output,
            createDependencies(context),
          );
          if (error !== null) {
            return [null, error] as ExposedResult<
              never,
              R extends ExposedResult<unknown, infer E> ? E : never
            >;
          }
          const parsedOutput = v.safeParse(output, outputValue);
          if (!parsedOutput.success) {
            return exposedResult.internalServerError(
              formatIssues(parsedOutput.issues),
            );
          }
          if (cache !== undefined && cacheKey !== undefined) {
            try {
              await cache.add(
                { key: cacheKey, value: parsedOutput.output },
                context,
              );
            } catch {}
          }
          return exposedResult.ok(parsedOutput.output);
        });
      }
      if (isCachedWired) {
        const invalidate = async function (
          value: v.InferInput<I>,
          context?: unknown,
        ): Promise<Result<void, unknown>> {
          const parsed = v.safeParse(input, value);
          if (!parsed.success) {
            return result.error(formatIssues(parsed.issues));
          }
          const cache = resolveCache(serviceCache, context);
          if (cache === undefined) {
            return result.error("Cache is not configured");
          }
          const key = cacheKeyFromInput(parsed.output);
          try {
            const [, error] = await cache.invalidateByKey({ key }, context);
            if (error !== null) {
              return result.error(error);
            }
            return result.ok(undefined);
          } catch (error) {
            return result.error(error);
          }
        };
        Object.assign(executeLayer, { invalidate });
      }
      const layer = executeLayer as unknown as ExposedLayerFunction<
        I,
        O,
        R,
        M,
        U,
        Repositories,
        Services,
        Cached
      > & {
        [layerSchemas]: { input: I; output: O };
        [_documentation]: string | undefined;
      };
      layer[layerSchemas] = { input, output };
      layer[_documentation] = layerDocumentation;
      return layer;
    }
    return defineLayer;
  }

  function createImplementation() {
    if (serviceInterface === undefined) {
      return undefined;
    }
    const layers = serviceInterface[serviceInterfaceLayers];
    const implement: Record<string, (handler: never) => unknown> = {};
    for (const [name, entry] of Object.entries(layers)) {
      implement[name] = function (handler: never) {
        if (entry.output === undefined) {
          throw new Error(
            `Interface layer "${name}" requires an output schema for an exposed service`,
          );
        }
        return layer({
          input: entry.input,
          output: entry.output as ObjectSchema,
          documentation: entry.documentation,
        })(handler as never);
      };
    }
    return implement;
  }

  function defineService<
    H extends Record<string, (...args: never[]) => unknown>,
  >(
    defineLayers: (
      helpers: {
        layer: typeof layer;
        result: typeof exposedResult;
        loggers: Loggers;
        documentation: string | undefined;
      } & (Definition extends ServiceInterface
        ? {
            implement: ExposedImplementedService<
              Definition,
              ExposedServiceDependencies<U, Repositories, Loggers, Services, M>,
              M,
              U,
              Repositories,
              Services,
              ServiceInterfaceCached
            >;
          }
        : {}),
    ) => Definition extends ServiceInterface
      ? H & MissingServiceInterfaceLayers<Definition, H>
      : H,
  ): H & BoundServiceMarker {
    const implement = createImplementation();
    const defined = defineLayers({
      layer,
      result: exposedResult,
      loggers: serviceLoggers,
      documentation,
      ...(implement !== undefined ? { implement: implement as never } : {}),
    } as never) as H;
    const service = {
      ...defined,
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
