import { exposedResult, type ExposedResult } from "./exposedResult";
import { result, type Result } from "./result";

export type MiddlewareResult<T, E> = Result<T, E> | ExposedResult<T, E>;

export const middlewareResult = {
  ...exposedResult,
  error: result.error,
};
