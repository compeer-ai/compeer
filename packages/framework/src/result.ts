export type Result<T, E> = [value: T, error: null] | [value: null, error: E];

function ok<T>(value: T): Result<T, never> {
  return [value, null];
}

function error<E>(error: E): Result<never, E> {
  return [null, error];
}

export const result = {
  ok,
  error,
};
