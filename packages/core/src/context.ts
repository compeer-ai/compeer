import * as v from "valibot";
import type { ObjectSchema } from "./objectSchema";
import type { Injected } from "./inject";
import type { BoundServiceMarker } from "./dependencies";
import type { MiddlewareFactory } from "./middleware";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;
const contextSchema = Symbol("contextSchema");

type LayerContext<L> = L extends (...args: never[]) => unknown
  ? Parameters<L> extends [infer _Input, infer Context]
    ? Context
    : never
  : never;

type ServiceContext<S> = {
  [K in keyof S]: LayerContext<S[K]>;
}[keyof S];

type ContextUnion<S> = {
  [K in keyof S]: ServiceContext<S[K]>;
}[keyof S];

type UnionToIntersection<U> = (
  U extends unknown ? (value: U) => void : never
) extends (value: infer I) => void
  ? I
  : never;

type DependencyContext<T> =
  T extends Injected<infer C, infer R>
    ? C | (R extends BoundServiceMarker ? ServiceContext<R> : never)
    : T extends BoundServiceMarker
      ? ServiceContext<T>
      : never;

type DependencyContexts<T> = {
  [K in keyof T]: DependencyContext<T[K]>;
}[keyof T];

export type ServiceContextUnion<
  M extends readonly MiddlewareFactory[],
  U,
  R,
  S,
> =
  | Parameters<M[number]>[0]
  | DependencyContexts<U>
  | DependencyContexts<R>
  | DependencyContexts<S>;

export type ServiceContextArguments<
  M extends readonly MiddlewareFactory[],
  U,
  R,
  S,
> = [ServiceContextUnion<M, U, R, S>] extends [never]
  ? [context?: unknown]
  : [context: UnionToIntersection<ServiceContextUnion<M, U, R, S>>];

export type InferredServiceContext<
  M extends readonly MiddlewareFactory[],
  U,
  R,
  S,
> = UnionToIntersection<ServiceContextUnion<M, U, R, S>>;

type RequiredContext<S> = UnionToIntersection<ContextUnion<S>>;

export type EntrypointOptions<S, Source> = [ContextUnion<S>] extends [never]
  ? [options?: { context?: (source: Source) => unknown | Promise<unknown> }]
  : [
      options: {
        context: (
          source: Source,
        ) => RequiredContext<S> | Promise<RequiredContext<S>>;
      },
    ];

type ContextFields<I, O> = {
  set<K extends keyof I & string>(key: K, value: I[K]): void;
  get<K extends keyof O & string>(key: K): O[K] | undefined;
  require<K extends keyof O & string>(key: K): NonNullable<O[K]>;
  delete<K extends keyof I & string>(key: K): void;
};

export type Context<T extends ObjectSchema> = ContextFields<
  v.InferInput<T>,
  v.InferOutput<T>
> & {
  readonly [contextSchema]: T extends { readonly entries: infer E } ? E : never;
};

export function createContext<T extends ObjectSchema>(schema: T): Context<T> {
  const objectSchema = schema as T & {
    entries: Record<string, Schema>;
    rest?: Schema;
  };
  const values = new Map<string, unknown>();

  function set<K extends keyof v.InferInput<T> & string>(
    key: K,
    value: v.InferInput<T>[K],
  ): void {
    let entry: Schema | undefined;
    if (Object.hasOwn(objectSchema.entries, key)) {
      entry = objectSchema.entries[key];
    } else {
      entry = objectSchema.rest;
    }
    if (!entry) {
      throw new TypeError(`Unknown context key: ${key}`);
    }
    values.set(key, v.parse(entry, value));
  }

  function get<K extends keyof v.InferOutput<T> & string>(
    key: K,
  ): v.InferOutput<T>[K] | undefined {
    return values.get(key) as v.InferOutput<T>[K] | undefined;
  }

  function remove<K extends keyof v.InferInput<T> & string>(key: K): void {
    values.delete(key);
  }

  function _require<K extends keyof v.InferOutput<T> & string>(
    key: K,
  ): NonNullable<v.InferOutput<T>[K]> {
    const value = get(key);
    if (value === undefined || value === null) {
      throw new Error(`Context value "${key}" is missing`);
    }
    return value as NonNullable<v.InferOutput<T>[K]>;
  }

  return {
    [contextSchema]: objectSchema.entries as Context<T>[typeof contextSchema],
    set,
    get,
    require: _require,
    delete: remove,
  };
}
