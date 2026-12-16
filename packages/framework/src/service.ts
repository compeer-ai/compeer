import * as v from "valibot";
import { result, type Result } from "./result";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;
type Utility = (...args: never[]) => Promise<Result<unknown, unknown>>;

export function createService<
  U extends Record<string, Utility> = Record<string, never>,
>({ utilities }: { utilities?: U }) {
  const serviceUtilities = utilities ?? ({} as U);

  function layer<T extends Schema>(schema: T) {
    return function <R extends Result<unknown, unknown>>(
      execute: (args: v.InferOutput<T> & { utilities: U }) => R | Promise<R>,
    ) {
      return async (
        input: v.InferInput<T>,
      ): Promise<R | Result<never, v.InferIssue<T>[]>> => {
        const parsed = v.safeParse(schema, input);
        if (!parsed.success) {
          return result.error(parsed.issues);
        }

        return execute(
          Object.assign({}, parsed.output, { utilities: serviceUtilities }),
        );
      };
    };
  }

  return function <H extends Record<string, (...args: never[]) => unknown>>(
    defineLayers: (helpers: {
      layer: typeof layer;
      result: typeof result;
    }) => H,
  ): H {
    return defineLayers({ layer, result });
  };
}

export const Service = createService;
