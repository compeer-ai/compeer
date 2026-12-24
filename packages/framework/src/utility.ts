import * as v from "valibot";
import { result, type Result } from "./result";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;

export const utilitySchemas = Symbol("utilitySchemas");

export function createUtility<
  I extends Schema,
  L extends Record<string, unknown> = Record<string, never>,
>(
  input: I,
  options?: { loggers?: L },
): <R extends Result<unknown, unknown>>(
  handler: (
    args: v.InferOutput<I>,
    helpers: { result: typeof result; loggers: L },
  ) => R | Promise<R>,
) => (input: v.InferInput<I>) => Promise<R | Result<never, v.InferIssue<I>[]>>;
export function createUtility<
  I extends Schema,
  O extends Schema,
  L extends Record<string, unknown> = Record<string, never>,
>(
  schemas: {
    input: I;
    output: O;
  },
  options?: { loggers?: L },
): <R extends Result<v.InferInput<O>, unknown>>(
  handler: (
    args: v.InferOutput<I>,
    helpers: { result: typeof result; loggers: L },
  ) => R | Promise<R>,
) => (
  input: v.InferInput<I>,
) => Promise<
  Result<
    v.InferOutput<O>,
    | Exclude<R extends Result<unknown, infer E> ? E : never, null>
    | v.InferIssue<I>[]
    | v.InferIssue<O>[]
  >
>;
export function createUtility<
  I extends Schema,
  L extends Record<string, unknown> = Record<string, never>,
>(
  definition: I | { input: I; output: Schema },
  options?: { loggers?: L },
): unknown {
  const input = "input" in definition ? definition.input : definition;
  const output = "input" in definition ? definition.output : undefined;
  const loggers = options?.loggers ?? ({} as L);

  function defineUtility<R extends Result<unknown, unknown>>(
    handler: (
      args: v.InferOutput<I>,
      helpers: { result: typeof result; loggers: L },
    ) => R | Promise<R>,
  ) {
    async function executeUtility(
      value: v.InferInput<I>,
    ): Promise<Result<unknown, unknown>> {
      const parsed = v.safeParse(input, value);
      if (!parsed.success) {
        return result.error(parsed.issues);
      }

      const handled = await handler(parsed.output, { result, loggers });
      if (handled[1] !== null || !output) {
        return handled;
      }
      const parsedOutput = v.safeParse(output, handled[0]);
      if (!parsedOutput.success) {
        return result.error(parsedOutput.issues);
      }
      return result.ok(parsedOutput.output);
    }

    const utility = executeUtility as typeof executeUtility & {
      [utilitySchemas]: { input: I; output: Schema | undefined };
    };
    utility[utilitySchemas] = { input, output };
    return utility;
  }
  return defineUtility;
}

export const Utility = createUtility;
