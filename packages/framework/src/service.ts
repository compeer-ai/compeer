import * as v from "valibot";
import { result, type Result } from "./result";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;

type Utility = (...args: never[]) => Promise<Result<unknown, unknown>>;

interface ServiceArgs<
  T extends Schema,
  R extends Result<unknown, unknown>,
  U extends Record<string, Utility>,
> {
  schema: T;
  utilities?: U;
  handler: (args: v.InferOutput<T> & { utilities: U }) => R | Promise<R>;
}

export function Service<
  T extends Schema,
  R extends Result<unknown, unknown>,
  U extends Record<string, Utility> = Record<string, never>,
>({ schema, utilities, handler }: ServiceArgs<T, R, U>) {
  return async (
    input: v.InferInput<T>,
  ): Promise<R | Result<never, v.InferIssue<T>[]>> => {
    const parsed = v.safeParse(schema, input);
    if (!parsed.success) {
      return result.error(parsed.issues);
    }
    return handler(
      Object.assign({}, parsed.output, { utilities: utilities ?? ({} as U) }),
    );
  };
}
