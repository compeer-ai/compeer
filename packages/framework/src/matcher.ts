import * as v from "valibot";
import type { ObjectSchema } from "./objectSchema";
import { result, type Result } from "./result";

type Success<R> = R extends [infer T, null] ? Exclude<T, null> : never;
type Failure<R> = R extends [null, infer E] ? E : never;

type MatcherCase<T, E> = {
  readonly predicate: (input: never) => boolean;
  readonly handler: (input: never) => Result<T, E> | Promise<Result<T, E>>;
};

type CaseSuccess<C> = {
  [K in keyof C]: C[K] extends MatcherCase<infer T, unknown> ? T : never;
}[keyof C];

type CaseError<C> = {
  [K in keyof C]: C[K] extends MatcherCase<unknown, infer E> ? E : never;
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
    : unknown;

type Case = {
  predicate: (input: never) => boolean;
  handler: (
    input: never,
  ) => Result<unknown, unknown> | Promise<Result<unknown, unknown>>;
};

export function createMatcher<S extends ObjectSchema>(schema: S) {
  function defineMatcher<
    C extends Record<string, MatcherCase<unknown, unknown>>,
  >(
    define: (helpers: {
      match: (options: {
        predicate: (input: v.InferOutput<S>) => boolean;
      }) => <R extends Result<unknown, unknown>>(
        handler: (input: v.InferOutput<S>) => R | Promise<R>,
      ) => MatcherCase<Success<R>, Failure<R>>;
      result: typeof result;
    }) => C & ValidCases<C>,
  ): (
    input: v.InferInput<S>,
  ) => Promise<
    Result<
      CaseSuccess<C>,
      CaseError<C> | v.InferIssue<S>[] | "No matching matcher case"
    >
  > {
    function match(options: {
      predicate: (input: v.InferOutput<S>) => boolean;
    }) {
      function defineCase<R extends Result<unknown, unknown>>(
        handler: (input: v.InferOutput<S>) => R | Promise<R>,
      ): MatcherCase<Success<R>, Failure<R>> {
        const caseDefinition = {
          predicate: options.predicate,
          handler,
        };
        return caseDefinition as unknown as MatcherCase<Success<R>, Failure<R>>;
      }
      return defineCase;
    }

    const defined = define({ match, result });
    const cases = Object.values(defined) as unknown as Case[];

    async function executeMatcher(
      input: v.InferInput<S>,
    ): Promise<
      Result<unknown, unknown | v.InferIssue<S>[] | "No matching matcher case">
    > {
      const parsed = v.safeParse(schema, input);
      if (!parsed.success) {
        return result.error(parsed.issues);
      }
      const outcomes = await Promise.all(
        cases.map(async function (caseDefinition) {
          const predicate = caseDefinition.predicate as unknown as (
            input: v.InferOutput<S>,
          ) => boolean;
          const caseSchema = v.pipe(schema, v.check(predicate));
          const caseParsed = v.safeParse(caseSchema, input);
          if (!caseParsed.success) {
            return null;
          }
          return await caseDefinition.handler(caseParsed.output as never);
        }),
      );
      for (const outcome of outcomes) {
        if (outcome !== null) {
          return outcome;
        }
      }
      return result.error("No matching matcher case");
    }

    return executeMatcher as unknown as (
      input: v.InferInput<S>,
    ) => Promise<
      Result<
        CaseSuccess<C>,
        CaseError<C> | v.InferIssue<S>[] | "No matching matcher case"
      >
    >;
  }
  return defineMatcher;
}
