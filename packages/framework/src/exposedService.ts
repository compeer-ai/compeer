import * as v from "valibot";
import { exposedResult, type ExposedResult } from "./exposedResult";
import type { Result } from "./result";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;
type Utility = (...args: never[]) => Promise<Result<unknown, unknown>>;

export const layerSchemas = Symbol("layerSchemas");

export function createExposedService<
  U extends Record<string, Utility> = Record<string, never>,
>({ utilities }: { utilities?: U } = {}) {
  const serviceUtilities = utilities ?? ({} as U);

  function layer<I extends Schema, O extends Schema>({
    input,
    output,
  }: {
    input: I;
    output: O;
  }) {
    return function <R extends ExposedResult<v.InferInput<O>, unknown>>(
      execute: (args: v.InferOutput<I> & { utilities: U }) => R | Promise<R>,
    ) {
      async function executeLayer(
        value: v.InferInput<I>,
      ): Promise<
        ExposedResult<
          v.InferOutput<O>,
          | (R extends ExposedResult<unknown, infer E> ? E : never)
          | v.InferIssue<I>[]
          | v.InferIssue<O>[]
        >
      > {
        const parsed = v.safeParse(input, value);
        if (!parsed.success) {
          return exposedResult.badRequest(parsed.issues);
        }

        const result = await execute(
          Object.assign({}, parsed.output, { utilities: serviceUtilities }),
        );
        const [outputValue, error] = result;
        if (error !== null)
          return result as ExposedResult<
            never,
            R extends ExposedResult<unknown, infer E> ? E : never
          >;

        const parsedOutput = v.safeParse(output, outputValue);
        if (!parsedOutput.success) {
          return exposedResult.internalServerError(parsedOutput.issues);
        }
        return exposedResult.ok(parsedOutput.output);
      }

      return Object.assign(executeLayer, {
        [layerSchemas]: { input, output },
      });
    };
  }

  return function <H extends Record<string, (...args: never[]) => unknown>>(
    defineLayers: (helpers: {
      layer: typeof layer;
      result: typeof exposedResult;
    }) => H,
  ): H {
    return defineLayers({ layer, result: exposedResult });
  };
}
