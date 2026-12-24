import type { Result } from "./result";

export type MiddlewareFactory<E = unknown> = (
  context: never,
) => () => Promise<Result<void, E>>;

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
  ? []
  : [context: MiddlewareContext<M>];

export type MiddlewareError<M extends readonly MiddlewareFactory[]> =
  Awaited<ReturnType<ReturnType<M[number]>>> extends Result<void, infer E>
    ? E
    : never;

export async function runMiddleware<M extends readonly MiddlewareFactory[]>(
  middleware: M,
  context: unknown,
): Promise<Result<void, MiddlewareError<M>>> {
  if (middleware.length > 0 && context === undefined) {
    throw new TypeError("Middleware requires a context");
  }
  for (const factory of middleware) {
    const outcome = await factory(context as never)();
    if (outcome[1] !== null) {
      return outcome as Result<never, MiddlewareError<M>>;
    }
  }
  return [undefined, null];
}
