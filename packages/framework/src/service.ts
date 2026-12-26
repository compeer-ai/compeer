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

type Utility = (...args: never[]) => Promise<Result<unknown, unknown>>;

export function createService<
  U extends Record<string, Utility | ((context: never) => Utility)> = Record<
    string,
    never
  >,
  Repositories extends Record<string, unknown> = Record<string, never>,
  Loggers extends Record<string, unknown> = Record<string, never>,
  Services extends Record<string, unknown> = Record<string, never>,
  M extends readonly MiddlewareFactory[] = [],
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

  function layer<T extends ObjectSchema>({
    input: inputSchema,
    documentation: layerDocumentation = documentation,
  }: {
    input: T;
    documentation?: string;
  }) {
    function defineLayer<R extends Result<unknown, unknown>>(
      execute: (
        input: v.InferOutput<T>,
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
        input: v.InferInput<T>,
        ...args: ServiceContextArguments<M, U, Repositories, Services>
      ): Promise<R | Result<never, v.InferIssue<T>[] | MiddlewareError<M>>> {
        const [context] = args;
        return cleanup(async function (defer) {
          const middlewareResult = await executeMiddleware(
            serviceMiddleware,
            context,
            defer,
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
      documentation: string | undefined;
    }) => H,
  ): H & BoundServiceMarker {
    return bindService({
      ...defineLayers({
        layer,
        result,
        repositories: serviceRepositories,
        loggers: serviceLoggers,
        documentation,
      }),
    });
  }
  return defineService;
}

export const Service = createService;
