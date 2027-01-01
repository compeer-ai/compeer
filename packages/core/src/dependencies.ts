import * as v from "valibot";
import { injected, type Injected } from "./inject";

export const bindContext = Symbol.for("@compeer-ai/core/bindContext");

export type BoundDependencies<T> = {
  [K in keyof T]: T[K] extends Injected<never, infer R>
    ? R extends BoundServiceMarker
      ? BoundService<R>
      : R
    : T[K] extends BoundServiceMarker
      ? BoundService<T[K]>
      : T[K];
};

type BoundService<T> = {
  [P in keyof T as P extends symbol ? never : P]: T[P] extends (
    input: infer I,
    ...args: never[]
  ) => infer R
    ? ((input: I) => R) &
        (T[P] extends {
          invalidate: (input: I, ...args: never[]) => infer IR;
        }
          ? { invalidate: (input: I) => IR }
          : {})
    : T[P];
};

export type BoundRepositories<T> = {
  [K in keyof T]: T[K] extends Injected<never, infer R> ? R : T[K];
};

export type BoundServiceMarker = {
  readonly [bindContext]: (context: unknown) => unknown;
};

export function bindDependencies<T extends Record<string, unknown>>(
  dependencies: T,
  context: unknown,
): BoundDependencies<T> {
  const bound: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(dependencies)) {
    if (typeof value === "function" && injected in value) {
      const resolved = (value as Injected<unknown, unknown>)(context);
      if (
        (typeof resolved === "function" ||
          (typeof resolved === "object" && resolved !== null)) &&
        bindContext in resolved
      ) {
        bound[key] = (
          resolved as { [bindContext]: (context: unknown) => unknown }
        )[bindContext](context);
      } else {
        bound[key] = resolved;
      }
      continue;
    }
    if (
      (typeof value === "function" ||
        (typeof value === "object" && value !== null)) &&
      bindContext in value
    ) {
      bound[key] = (value as { [bindContext]: (context: unknown) => unknown })[
        bindContext
      ](context);
    } else {
      bound[key] = value;
    }
  }
  return bound as BoundDependencies<T>;
}

export function bindRepositories<T extends Record<string, unknown>>(
  repositories: T,
  context: unknown,
): BoundRepositories<T> {
  const bound: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(repositories)) {
    const repository =
      typeof value === "function" && injected in value
        ? (value as Injected<unknown, unknown>)(context)
        : value;
    if (
      repository &&
      typeof repository === "object" &&
      bindContext in repository
    ) {
      bound[key] = (
        repository as { [bindContext]: (context: unknown) => unknown }
      )[bindContext](context);
    } else {
      bound[key] = repository;
    }
  }
  return bound as BoundRepositories<T>;
}

type InvalidatableLayer = {
  invalidate: (input: never, context?: unknown) => unknown;
};

function isInvalidatableLayer(layer: unknown): layer is InvalidatableLayer {
  if (v.is(v.function(), layer)) {
    return "invalidate" in layer && v.is(v.function(), layer.invalidate);
  }
  if (v.is(v.record(v.string(), v.unknown()), layer)) {
    return "invalidate" in layer && v.is(v.function(), layer.invalidate);
  }
  return false;
}

function bindLayer(layer: (...args: never[]) => unknown, context: unknown) {
  const boundLayer = function (input: never) {
    return layer(input, context as never);
  };
  if (!isInvalidatableLayer(layer)) {
    return boundLayer;
  }
  const invalidate = layer.invalidate;
  return Object.assign(boundLayer, {
    invalidate: function (input: never) {
      return invalidate(input, context);
    },
  });
}

export function bindService<
  T extends Record<string, (...args: never[]) => unknown>,
>(service: T): T & BoundServiceMarker {
  Object.defineProperty(service, bindContext, {
    value: function (context: unknown) {
      const bound: Record<string, unknown> = {};
      for (const [key, layer] of Object.entries(service)) {
        bound[key] = bindLayer(layer, context);
      }
      return bound;
    },
  });
  return service as T & BoundServiceMarker;
}
