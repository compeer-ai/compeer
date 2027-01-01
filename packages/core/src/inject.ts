import type { Context } from "./context";
import type { ObjectSchema } from "./objectSchema";

export const injected = Symbol.for("@compeer-ai/core/injected");

export type Injected<C, T> = ((context: C) => T) & {
  readonly [injected]: true;
};

export function inject<T extends ObjectSchema>(options: {
  context: T;
}): <R>(
  factory: (helpers: { context: Context<T> }) => R,
) => Injected<Context<T>, R>;
export function inject<C>(options: {
  context: (...args: never[]) => C;
}): <R>(factory: (helpers: { context: C }) => R) => Injected<C, R>;
export function inject({ context: _context }: { context: unknown }): unknown {
  return function defineInjection<T>(
    factory: (helpers: { context: unknown }) => T,
  ): Injected<unknown, T> {
    function resolve(context: unknown): T {
      if (context === undefined || context === null) {
        throw new TypeError("Injected dependency requires a context");
      }
      return factory({ context });
    }
    return Object.assign(resolve, { [injected]: true as const });
  };
}
