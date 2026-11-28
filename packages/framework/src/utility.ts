import * as v from "valibot";
import { result, type Result } from "./result";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;

interface UtilityArgs<T extends Schema, R extends Result<unknown, unknown>> {
  schema: T;
  handler: (args: v.InferOutput<T>) => R | Promise<R>;
}

export function Utility<T extends Schema, R extends Result<unknown, unknown>>({
  schema,
  handler,
}: UtilityArgs<T, R>) {
  return async (
    input: v.InferInput<T>,
  ): Promise<R | Result<never, v.InferIssue<T>[]>> => {
    const parsed = v.safeParse(schema, input);
    if (!parsed.success) {
      return result.error(parsed.issues);
    }

    return handler(parsed.output);
  };
}
