import * as v from "valibot";
import type { ObjectSchema } from "./objectSchema";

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

export type Context<T extends ObjectSchema> = {
  readonly [contextSchema]: T;
  set<K extends keyof v.InferInput<T> & string>(
    key: K,
    value: v.InferInput<T>[K],
  ): void;
  get<K extends keyof v.InferOutput<T> & string>(
    key: K,
  ): v.InferOutput<T>[K] | undefined;
};

export function createContext<T extends ObjectSchema>(schema: T): Context<T> {
  const isObjectSchema =
    schema &&
    ["object", "loose_object", "strict_object", "object_with_rest"].includes(
      schema.type,
    );
  if (!schema || !isObjectSchema) {
    throw new TypeError("Context schema must be an object schema");
  }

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

  return { [contextSchema]: schema, set, get };
}
