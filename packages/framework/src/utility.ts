import * as v from "valibot";
import { result, type Result } from "./result";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;

export function createUtility<T extends Schema>(schema: T) {
  return function <R extends Result<unknown, unknown>>(
    handler: (
      args: v.InferOutput<T>,
      helpers: { result: typeof result },
    ) => R | Promise<R>,
  ) {
    return async (
      input: v.InferInput<T>,
    ): Promise<R | Result<never, v.InferIssue<T>[]>> => {
      const parsed = v.safeParse(schema, input);
      if (!parsed.success) {
        return result.error(parsed.issues);
      }

      return handler(parsed.output, { result });
    };
  };
}

export const Utility = createUtility;
