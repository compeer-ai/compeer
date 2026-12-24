import type { Context } from "./context";
import { exposedResult } from "./exposedResult";
import type { ObjectSchema } from "./objectSchema";
import { result, type Result } from "./result";

export function createMiddleware<T extends ObjectSchema>({
  context,
}: {
  context: Context<T>;
}) {
  function defineMiddleware<E>(
    handler: (helpers: {
      context: Context<T>;
      error: typeof result.error;
      errorWithStatus: typeof exposedResult.errorWithStatus;
      next: () => void;
    }) => void | Result<never, E> | Promise<void | Result<never, E>>,
  ) {
    async function executeMiddleware(): Promise<Result<void, E>> {
      let continued = false;
      function next(): void {
        continued = true;
      }

      const handled = await handler({
        context,
        error: result.error,
        errorWithStatus: exposedResult.errorWithStatus,
        next,
      });
      if (handled) {
        return handled;
      }
      if (!continued) {
        throw new Error("Middleware must call next() or return an error");
      }
      return result.ok(undefined);
    }

    return executeMiddleware;
  }

  return defineMiddleware;
}
