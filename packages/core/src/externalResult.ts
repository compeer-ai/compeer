import { exposedResult } from "./exposedResult";

export type ExternalResult<T, E> =
  | [value: T, error: null]
  | [value: null, error: { status: number | null; error: E }];

function error<E>(error: E): ExternalResult<never, E> {
  return [null, { status: null, error }];
}

export const externalResult = {
  ...exposedResult,
  error,
};
