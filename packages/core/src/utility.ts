import * as v from "valibot";
import { result, type Result } from "./result";
import { documentation as _documentation } from "./documentation";
import { formatIssues } from "./issues";
import {
  bindContext,
  bindDependencies,
  bindRepositories,
  type BoundDependencies,
  type BoundRepositories,
} from "./dependencies";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;
type Utility = (...args: never[]) => Promise<Result<unknown, unknown>>;
type Utilities = Record<string, Utility | ((context: never) => Utility)>;
type UtilityOptions<
  L extends Record<string, unknown>,
  U extends Utilities,
  Repositories extends Record<string, unknown>,
  Services extends Record<string, unknown>,
> = {
  loggers?: L;
  utilities?: U;
  repositories?: Repositories;
  services?: Services;
  documentation?: string;
};
type UtilityHelpers<
  L extends Record<string, unknown>,
  U extends Utilities,
  Repositories extends Record<string, unknown>,
  Services extends Record<string, unknown>,
> = {
  result: typeof result;
  loggers: L;
  utilities: BoundDependencies<U>;
  repositories: BoundRepositories<Repositories>;
  services: BoundDependencies<Services>;
  documentation: string | undefined;
};

export const utilitySchemas = Symbol.for("@compeer-ai/core/utilitySchemas");

export function createUtility<
  I extends Schema,
  L extends Record<string, unknown> = Record<string, never>,
  U extends Utilities = Record<string, never>,
  Repositories extends Record<string, unknown> = Record<string, never>,
  Services extends Record<string, unknown> = Record<string, never>,
>(
  input: I,
  options?: UtilityOptions<L, U, Repositories, Services>,
): <R extends Result<unknown, unknown>>(
  handler: (
    args: v.InferOutput<I>,
    helpers: UtilityHelpers<L, U, Repositories, Services>,
  ) => R | Promise<R>,
) => (
  input: v.InferInput<I>,
  context?: unknown,
) => Promise<R | Result<never, string>>;
export function createUtility<
  I extends Schema,
  O extends Schema,
  L extends Record<string, unknown> = Record<string, never>,
  U extends Utilities = Record<string, never>,
  Repositories extends Record<string, unknown> = Record<string, never>,
  Services extends Record<string, unknown> = Record<string, never>,
>(
  schemas: {
    input: I;
    output: O;
  },
  options?: UtilityOptions<L, U, Repositories, Services>,
): <R extends Result<v.InferInput<O>, unknown>>(
  handler: (
    args: v.InferOutput<I>,
    helpers: UtilityHelpers<L, U, Repositories, Services>,
  ) => R | Promise<R>,
) => (
  input: v.InferInput<I>,
  context?: unknown,
) => Promise<
  Result<
    v.InferOutput<O>,
    Exclude<R extends Result<unknown, infer E> ? E : never, null> | string
  >
>;
export function createUtility<
  I extends Schema,
  L extends Record<string, unknown> = Record<string, never>,
  U extends Utilities = Record<string, never>,
  Repositories extends Record<string, unknown> = Record<string, never>,
  Services extends Record<string, unknown> = Record<string, never>,
>(
  definition: I | { input: I; output: Schema },
  options?: UtilityOptions<L, U, Repositories, Services>,
): unknown {
  const input = "input" in definition ? definition.input : definition;
  const output = "input" in definition ? definition.output : undefined;
  const loggers = options?.loggers ?? ({} as L);
  const utilities = options?.utilities ?? ({} as U);
  const repositories = options?.repositories ?? ({} as Repositories);
  const services = options?.services ?? ({} as Services);
  const documentation = options?.documentation;

  function defineUtility<R extends Result<unknown, unknown>>(
    handler: (
      args: v.InferOutput<I>,
      helpers: UtilityHelpers<L, U, Repositories, Services>,
    ) => R | Promise<R>,
  ) {
    async function executeUtility(
      value: v.InferInput<I>,
      context?: unknown,
    ): Promise<Result<unknown, unknown>> {
      const parsed = v.safeParse(input, value);
      if (!parsed.success) {
        return result.error(formatIssues(parsed.issues));
      }

      const handled = await handler(parsed.output, {
        result,
        loggers,
        utilities: bindDependencies(utilities, context),
        repositories: bindRepositories(repositories, context),
        services: bindDependencies(services, context),
        documentation,
      });
      if (handled[1] !== null || !output) {
        return handled;
      }
      const parsedOutput = v.safeParse(output, handled[0]);
      if (!parsedOutput.success) {
        return result.error(formatIssues(parsedOutput.issues));
      }
      return result.ok(parsedOutput.output);
    }

    const utility = executeUtility as typeof executeUtility & {
      [utilitySchemas]: { input: I; output: Schema | undefined };
      [_documentation]: string | undefined;
    };
    utility[utilitySchemas] = { input, output };
    utility[_documentation] = documentation;
    Object.defineProperty(utility, bindContext, {
      value: function (context: unknown) {
        return function (value: v.InferInput<I>) {
          return executeUtility(value, context);
        };
      },
    });
    return utility;
  }
  return defineUtility;
}

export const Utility = createUtility;
