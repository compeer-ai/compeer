import * as v from "valibot";
import type { ObjectSchema } from "./objectSchema";
import { result, type Result } from "./result";

type Success<R> = R extends [infer T, null] ? Exclude<T, null> : never;
type Failure<R> = R extends [null, infer E] ? E : never;

type MatcherCase<T, E, S extends ObjectSchema = ObjectSchema> = {
  readonly schema: S;
  readonly handler: (input: never) => Result<T, E> | Promise<Result<T, E>>;
};

type CaseSuccess<C> = {
  [K in keyof C]: C[K] extends MatcherCase<infer T, unknown, ObjectSchema>
    ? T
    : never;
}[keyof C];

type CaseError<C> = {
  [K in keyof C]: C[K] extends MatcherCase<unknown, infer E, ObjectSchema>
    ? E
    : never;
}[keyof C];

type CaseTypes<C> = {
  [K in keyof C]: C[K] extends MatcherCase<unknown, unknown, infer S>
    ? S["type"]
    : never;
}[keyof C];

type AnyKeys<C> = {
  [K in keyof C]: C[K] extends MatcherCase<unknown, unknown, infer S>
    ? keyof v.InferOutput<S>
    : never;
}[keyof C];

type AllKeys<C> = keyof {
  [K in keyof C]: C[K] extends MatcherCase<unknown, unknown, infer S>
    ? v.InferOutput<S>
    : never;
}[keyof C];

type IsUnion<T, U = T> = [T] extends [never]
  ? false
  : T extends unknown
    ? [U] extends [T]
      ? false
      : true
    : never;

type ValidCases<C> =
  IsUnion<CaseSuccess<C>> extends true
    ? {
        readonly __error: "All match handlers must return the same result.ok type";
      }
    : IsUnion<CaseTypes<C>> extends true
      ? { readonly __error: "All match schemas must have the same type" }
      : [AnyKeys<C>] extends [AllKeys<C>]
        ? unknown
        : { readonly __error: "All match schemas must have the same shape" };

type SchemaShape = {
  type: ObjectSchema["type"];
  keys: string[];
  restType: unknown;
};

type DefinedCase = {
  schema: ObjectSchema;
  handler: (
    input: never,
  ) => Result<unknown, unknown> | Promise<Result<unknown, unknown>>;
};

function readSchemaShape(schema: unknown): SchemaShape {
  if (typeof schema !== "object" || schema === null) {
    throw new TypeError("Matcher schemas must be object schemas");
  }
  const candidate = schema as {
    type?: unknown;
    entries?: unknown;
    rest?: unknown;
  };
  if (
    candidate.type !== "object" &&
    candidate.type !== "loose_object" &&
    candidate.type !== "strict_object" &&
    candidate.type !== "object_with_rest"
  ) {
    throw new TypeError("Matcher schemas must be object schemas");
  }
  if (
    typeof candidate.entries !== "object" ||
    candidate.entries === null ||
    Array.isArray(candidate.entries)
  ) {
    throw new TypeError("Matcher schemas must be object schemas");
  }
  const rest =
    typeof candidate.rest === "object" && candidate.rest !== null
      ? (candidate.rest as { type?: unknown })
      : undefined;
  return {
    type: candidate.type,
    keys: Object.keys(candidate.entries as Record<string, unknown>).sort(),
    restType: rest?.type,
  };
}

function isSameShape(left: SchemaShape, right: SchemaShape): boolean {
  if (left.type !== right.type || left.restType !== right.restType) {
    return false;
  }
  if (left.keys.length !== right.keys.length) {
    return false;
  }
  for (let index = 0; index < left.keys.length; index++) {
    if (left.keys[index] !== right.keys[index]) {
      return false;
    }
  }
  return true;
}

export function createMatcher() {
  function defineMatcher<
    C extends Record<string, MatcherCase<unknown, unknown, ObjectSchema>>,
  >(
    define: (helpers: {
      match: <S extends ObjectSchema, R extends Result<unknown, unknown>>(
        schema: S,
        handler: (value: v.InferOutput<S>) => R | Promise<R>,
      ) => MatcherCase<Success<R>, Failure<R>, S>;
      result: typeof result;
    }) => C & ValidCases<C>,
  ): (
    input: unknown,
  ) => Promise<
    Result<CaseSuccess<C>, CaseError<C> | v.InferIssue<ObjectSchema>[]>
  > {
    let shape: SchemaShape | undefined;

    function match<S extends ObjectSchema, R extends Result<unknown, unknown>>(
      schema: S,
      handler: (value: v.InferOutput<S>) => R | Promise<R>,
    ): MatcherCase<Success<R>, Failure<R>, S> {
      const nextShape = readSchemaShape(schema);
      if (shape === undefined) {
        shape = nextShape;
      } else if (!isSameShape(shape, nextShape)) {
        throw new TypeError(
          "All schemas passed to match must have the same type and shape",
        );
      }
      const caseDefinition = {
        schema,
        handler,
      };
      return caseDefinition as unknown as MatcherCase<
        Success<R>,
        Failure<R>,
        S
      >;
    }

    const defined = define({ match, result });
    const cases = Object.values(defined) as unknown as DefinedCase[];

    async function executeMatcher(
      input: unknown,
    ): Promise<Result<unknown, unknown | v.InferIssue<ObjectSchema>[]>> {
      const outcomes = await Promise.all(
        cases.map(async function (caseDefinition) {
          const parsed = v.safeParse(caseDefinition.schema, input);
          if (!parsed.success) {
            return { matched: false as const, issues: parsed.issues };
          }
          const handled = await caseDefinition.handler(parsed.output as never);
          return { matched: true as const, handled };
        }),
      );
      for (const outcome of outcomes) {
        if (outcome.matched) {
          return outcome.handled;
        }
      }
      const issues: v.InferIssue<ObjectSchema>[] = [];
      for (const outcome of outcomes) {
        if (!outcome.matched) {
          issues.push(...outcome.issues);
        }
      }
      return result.error(issues);
    }

    return executeMatcher as unknown as (
      input: unknown,
    ) => Promise<
      Result<CaseSuccess<C>, CaseError<C> | v.InferIssue<ObjectSchema>[]>
    >;
  }
  return defineMatcher;
}
