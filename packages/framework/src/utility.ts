import * as v from "valibot";
import { result, type Result } from "./result";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;

export function Utility<T extends Schema>(schema: T) {
  return function <R extends Result<unknown, unknown>>(
    handler: (args: v.InferOutput<T>) => R | Promise<R>,
  ) {
    return async (
      input: v.InferInput<T>,
    ): Promise<R | Result<never, v.InferIssue<T>[]>> => {
      const parsed = v.safeParse(schema, input);
      if (!parsed.success) {
        return result.error(parsed.issues);
      }

      return handler(parsed.output);
    };
  };
}
