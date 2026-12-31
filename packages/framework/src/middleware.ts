import type { Context } from "./context";
import { middlewareResult } from "./middlewareResult";
import type { ObjectSchema } from "./objectSchema";
import { result, type Result } from "./result";
import { cleanup } from "./cleanup";

export type MiddlewareFactory<E = unknown> = (
  context: never,
) => (
  defer?: (cleanup: () => void | Promise<void>) => void,
) => Promise<Result<void, E>>;

type UnionToIntersection<U> = (
  U extends unknown ? (value: U) => void : never
) extends (value: infer I) => void
  ? I
  : never;

export type MiddlewareContext<M extends readonly MiddlewareFactory[]> =
  UnionToIntersection<Parameters<M[number]>[0]>;

export type MiddlewareArguments<M extends readonly MiddlewareFactory[]> = [
  M[number],
] extends [never]
  ? [context?: unknown]
  : [context: MiddlewareContext<M>];

export type MiddlewareError<M extends readonly MiddlewareFactory[]> =
  M extends readonly []
    ? never
    : Awaited<ReturnType<ReturnType<M[number]>>> extends Result<void, infer E>
      ? E
      : never;

export async function executeMiddleware<M extends readonly MiddlewareFactory[]>(
  middleware: M,
  context: unknown,
  defer?: (cleanup: () => void | Promise<void>) => void,
): Promise<Result<void, MiddlewareError<M>>> {
  if (middleware.length > 0 && context === undefined) {
    throw new TypeError("Middleware requires a context");
  }
  for (const factory of middleware) {
    const outcome = await factory(context as never)(defer);
    const [, error] = outcome;
    if (error !== null) {
      return outcome as Result<never, MiddlewareError<M>>;
    }
  }
  return [undefined, null];
}

export function createMiddleware<T extends ObjectSchema>({
  context,
}: {
  context: Context<T>;
}) {
  function defineMiddleware<E>(
    handler: (helpers: {
      context: Context<T>;
      middlewareResult: typeof middlewareResult;
      error: typeof middlewareResult.error;
      errorWithStatus: typeof middlewareResult.errorWithStatus;
      next: () => void;
      defer: (cleanup: () => void | Promise<void>) => void;
    }) => void | Result<never, E> | Promise<void | Result<never, E>>,
  ) {
    async function executeMiddlewareInvocation(
      defer?: (cleanup: () => void | Promise<void>) => void,
    ): Promise<Result<void, E>> {
      if (!defer) {
        return cleanup(executeMiddlewareInvocation);
      }
      let continued = false;
      function next(): void {
        continued = true;
      }

      const handled = await handler({
        context,
        middlewareResult,
        error: middlewareResult.error,
        errorWithStatus: middlewareResult.errorWithStatus,
        next,
        defer,
      });
      if (handled) {
        return handled;
      }
      if (!continued) {
        throw new Error("Middleware must call next() or return an error");
      }
      return result.ok(undefined);
    }

    return executeMiddlewareInvocation;
  }

  return defineMiddleware;
}
