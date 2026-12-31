import * as v from "valibot";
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

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;
type Utility = (...args: never[]) => Promise<Result<unknown, unknown>>;
type ResultError<R> = R extends Result<unknown, infer E> ? E : never;
type LayerFailure<M extends readonly MiddlewareFactory[]> = Result<
  never,
  string | MiddlewareError<M>
>;

type ServiceDependencies<
  U,
  Repositories,
  Loggers,
  Services,
  M extends readonly MiddlewareFactory[],
> = {
  utilities: BoundDependencies<U>;
  repositories: BoundRepositories<Repositories>;
  services: BoundDependencies<Services>;
  loggers: Loggers;
  documentation: string | undefined;
  context: InferredServiceContext<M, U, Repositories, Services>;
};

type LayerFunction<
  T extends Schema,
  Return extends Result<unknown, unknown> | Promise<Result<unknown, unknown>>,
  M extends readonly MiddlewareFactory[],
  U,
  Repositories,
  Services,
  Cached extends boolean,
> = ((
  input: v.InferInput<T>,
  ...args: ServiceContextArguments<M, U, Repositories, Services>
) => Return extends Promise<infer R extends Result<unknown, unknown>>
  ? Promise<R | LayerFailure<M>>
  : Return extends Result<unknown, unknown>
    ? Return | LayerFailure<M>
    : never) &
  (Cached extends true
    ? {
        invalidate: (
          input: v.InferInput<T>,
          context?: unknown,
        ) => Promise<Result<void, unknown>>;
      }
    : {});

type ServiceInterfaceImplementLayer<
  L,
  Dependencies,
  M extends readonly MiddlewareFactory[],
  U,
  Repositories,
  Services,
  Cached extends boolean,
> =
  L extends ServiceInterfaceLayer<infer Input, infer Output>
    ? Output extends Schema
      ? <R extends Result<v.InferInput<Output>, unknown>>(
          handler: (
            input: v.InferOutput<Input>,
            dependencies: Dependencies,
          ) => R | Promise<R>,
        ) => LayerFunction<
          Input,
          Result<v.InferOutput<Output>, ResultError<R> | string>,
          M,
          U,
          Repositories,
          Services,
          Cached
        >
      : <R extends Result<unknown, unknown>>(
          handler: (
            input: v.InferOutput<Input>,
            dependencies: Dependencies,
          ) => R | Promise<R>,
        ) => LayerFunction<Input, R, M, U, Repositories, Services, Cached>
    : never;

type ImplementedService<
  I extends ServiceInterface,
  Dependencies,
  M extends readonly MiddlewareFactory[],
  U,
  Repositories,
  Services,
  Cached extends boolean,
> = {
  [K in Extract<keyof I, string>]: ServiceInterfaceImplementLayer<
    I[K],
    Dependencies,
    M,
    U,
    Repositories,
    Services,
    Cached
  >;
};

export function createService<
  U extends Record<string, Utility | ((context: never) => Utility)> = Record<
    string,
    never
  >,
  Repositories extends Record<string, unknown> = Record<string, never>,
  Loggers extends Record<string, unknown> = Record<string, never>,
  Services extends Record<string, unknown> = Record<string, never>,
  M extends readonly MiddlewareFactory[] = [],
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

  function layer<T extends Schema, LayerCache extends boolean = true>({
    input: inputSchema,
    documentation: layerDocumentation = documentation,
    cache: layerCache = true as LayerCache,
  }: {
    input: T;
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
    ): ServiceDependencies<U, Repositories, Loggers, Services, M> {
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

    function defineLayer<
      Return extends
        Result<unknown, unknown> | Promise<Result<unknown, unknown>>,
    >(
      execute: (
        input: v.InferOutput<T>,
        dependencies: ServiceDependencies<
          U,
          Repositories,
          Loggers,
          Services,
          M
        >,
      ) => Return,
    ): LayerFunction<T, Return, M, U, Repositories, Services, Cached> {
      function executeLayer(
        input: v.InferInput<T>,
        ...args: ServiceContextArguments<M, U, Repositories, Services>
      ) {
        const [context] = args;
        if (serviceMiddleware.length === 0 && !isCachedWired) {
          const parsed = v.safeParse(inputSchema, input);
          if (!parsed.success) {
            const failure = result.error(formatIssues(parsed.issues));
            if (execute.constructor.name === "AsyncFunction") {
              return Promise.resolve(failure);
            }
            return failure;
          }
          return execute(parsed.output, createDependencies(context));
        }
        return cleanup(async function (defer) {
          const middlewareResult = await executeMiddleware(
            serviceMiddleware,
            context,
            defer,
          );
          const [, middlewareError] = middlewareResult;
          if (middlewareError !== null) {
            return middlewareResult as LayerFailure<M>;
          }
          const parsed = v.safeParse(inputSchema, input);
          if (!parsed.success) {
            return result.error(formatIssues(parsed.issues));
          }
          let cache: ReturnType<typeof resolveCache> | undefined;
          if (isCachedWired) {
            cache = resolveCache(serviceCache, context);
          }
          if (cache !== undefined) {
            const key = cacheKeyFromInput(parsed.output);
            try {
              const [cached, cacheError] = await cache.get({ key }, context);
              if (cacheError === null && cached !== null && cached.hit) {
                return result.ok(cached.value) as never;
              }
            } catch {}
            const [value, error] = await execute(
              parsed.output,
              createDependencies(context),
            );
            if (error !== null) {
              return result.error(error) as never;
            }
            try {
              await cache.add({ key, value }, context);
            } catch {}
            return result.ok(value) as never;
          }
          return execute(parsed.output, createDependencies(context));
        });
      }
      if (isCachedWired) {
        const invalidate = async function (
          value: v.InferInput<T>,
          context?: unknown,
        ): Promise<Result<void, unknown>> {
          const parsed = v.safeParse(inputSchema, value);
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
      return executeLayer as unknown as LayerFunction<
        T,
        Return,
        M,
        U,
        Repositories,
        Services,
        Cached
      >;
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
        if (entry.output !== undefined) {
          const outputSchema = entry.output;
          const wrappedHandler = async function (
            input: unknown,
            dependencies: unknown,
          ) {
            const [value, error] = await (
              handler as (
                input: unknown,
                dependencies: unknown,
              ) => Result<unknown, unknown> | Promise<Result<unknown, unknown>>
            )(input, dependencies);
            if (error !== null) {
              return result.error(error);
            }
            const parsed = v.safeParse(outputSchema, value);
            if (!parsed.success) {
              return result.error(formatIssues(parsed.issues));
            }
            return result.ok(parsed.output);
          };
          return layer({
            input: entry.input,
            documentation: entry.documentation,
          })(wrappedHandler as never);
        }
        return layer({
          input: entry.input,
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
        result: typeof result;
        repositories: Repositories;
        loggers: Loggers;
        documentation: string | undefined;
      } & (Definition extends ServiceInterface
        ? {
            implement: ImplementedService<
              Definition,
              ServiceDependencies<U, Repositories, Loggers, Services, M>,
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
      result,
      repositories: serviceRepositories,
      loggers: serviceLoggers,
      documentation,
      ...(implement !== undefined ? { implement: implement as never } : {}),
    } as never) as H;
    return bindService({
      ...defined,
    });
  }
  return defineService;
}

export const Service = createService;
