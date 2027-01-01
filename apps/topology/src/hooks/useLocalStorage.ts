import { createSignal, type Accessor } from "solid-js";
import {
  function_ as functionSchema,
  is,
  safeParse,
  type BaseIssue,
  type BaseSchema,
} from "valibot";

type StorageSchema<T> = BaseSchema<unknown, T, BaseIssue<unknown>>;
type StorageSetter<T> = (next: T | ((current: T) => T)) => void;

export function useLocalStorage<T>(args: {
  key: string;
  schema: StorageSchema<T>;
  fallback: T;
}): [Accessor<T>, StorageSetter<T>] {
  const { key, schema, fallback } = args;
  function resolveStorage(): Storage | null {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  }

  function read(): T {
    const storage = resolveStorage();
    if (!storage) {
      return fallback;
    }
    try {
      const raw = storage.getItem(key);
      if (!raw) {
        return fallback;
      }
      const parsed = safeParse(schema, JSON.parse(raw));
      if (!parsed.success) {
        return fallback;
      }
      return parsed.output;
    } catch {
      return fallback;
    }
  }

  const [value, setValue] = createSignal<T>(function () {
    return read();
  });

  function set(next: T | ((current: T) => T)): void {
    setValue(function (current) {
      let candidate: T;
      if (is(functionSchema(), next)) {
        candidate = (next as (current: T) => T)(current);
      } else {
        candidate = next as T;
      }
      const parsed = safeParse(schema, candidate);
      if (!parsed.success) {
        return current;
      }
      const storage = resolveStorage();
      if (storage) {
        try {
          storage.setItem(key, JSON.stringify(parsed.output));
        } catch {}
      }
      return parsed.output;
    });
  }

  return [value, set];
}
