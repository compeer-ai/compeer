import * as v from "valibot";
import { result, type Result } from "./result";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;
type Utility = (...args: never[]) => Promise<Result<unknown, unknown>>;

export function createService<
  U extends Record<string, Utility> = Record<string, never>,
  Repositories extends Record<string, unknown> = Record<string, never>,
>({
  utilities,
  repositories,
}: { utilities?: U; repositories?: Repositories } = {}) {
  const serviceUtilities = utilities ?? ({} as U);
  const serviceRepositories = repositories ?? ({} as Repositories);

  function layer<T extends Schema>({ input: inputSchema }: { input: T }) {
    function defineLayer<R extends Result<unknown, unknown>>(
      execute: (
        input: v.InferOutput<T>,
        dependencies: {
          utilities: U;
          repositories: typeof serviceRepositories;
        },
      ) => R | Promise<R>,
    ) {
      async function executeLayer(
        input: v.InferInput<T>,
      ): Promise<R | Result<never, v.InferIssue<T>[]>> {
        const parsed = v.safeParse(inputSchema, input);
        if (!parsed.success) {
          return result.error(parsed.issues);
        }
        return execute(parsed.output, {
          utilities: serviceUtilities,
          repositories: serviceRepositories,
        });
      }
      return executeLayer;
    }
    return defineLayer;
  }

  function defineService<
    H extends Record<string, (...args: never[]) => unknown>,
  >(
    defineLayers: (helpers: {
      layer: typeof layer;
      result: typeof result;
      repositories: Repositories;
    }) => H,
  ): H {
    return {
      ...defineLayers({ layer, result, repositories: serviceRepositories }),
    };
  }
  return defineService;
}

export const Service = createService;
