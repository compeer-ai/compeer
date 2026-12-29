import * as v from "valibot";
import { bindContext } from "./dependencies";
import { injected, type Injected } from "./inject";
import { createInterface, type InterfaceService } from "./interface";
import { result, type Result } from "./result";

const cacheHitSchema = v.union([
  v.object({ hit: v.literal(true), value: v.unknown() }),
  v.object({ hit: v.literal(false) }),
]);

export type CacheHit = v.InferOutput<typeof cacheHitSchema>;

export const cacheInterface = createInterface()(function ({ layer }) {
  return {
    get: layer({
      input: v.object({ key: v.string() }),
      output: cacheHitSchema,
    }),
    add: layer({
      input: v.object({ key: v.string(), value: v.unknown() }),
      output: v.undefined(),
    }),
    invalidateByKey: layer({
      input: v.object({ key: v.string() }),
      output: v.undefined(),
    }),
  };
});

export type CacheService = InterfaceService<typeof cacheInterface>;

export type CacheOption = CacheService | Injected<never, CacheService>;

function normalizeCacheKeyValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(normalizeCacheKeyValue);
  }
  if (value !== null && typeof value === "object") {
    if (value instanceof Date) {
      return value.toISOString();
    }
    const record = value as Record<string, unknown>;
    const entries = Object.keys(record)
      .filter(function (key) {
        return record[key] !== undefined;
      })
      .sort(function (left, right) {
        if (left < right) {
          return -1;
        }
        if (left > right) {
          return 1;
        }
        return 0;
      })
      .map(function (key) {
        return [key, normalizeCacheKeyValue(record[key])];
      });
    return Object.fromEntries(entries);
  }
  if (typeof value === "bigint") {
    return value.toString();
  }
  return value;
}

export function cacheKeyFromInput(input: unknown): string {
  const serialized = JSON.stringify(normalizeCacheKeyValue(input));
  if (serialized === undefined) {
    return "undefined";
  }
  return serialized;
}

export function resolveCache(
  cache: CacheOption | undefined,
  context: unknown,
): CacheService | undefined {
  if (cache === undefined) {
    return undefined;
  }
  let resolved: unknown = cache;
  if (typeof cache === "function" && injected in cache) {
    resolved = (cache as Injected<unknown, CacheService>)(context);
  }
  if (
    (typeof resolved === "function" ||
      (typeof resolved === "object" && resolved !== null)) &&
    bindContext in resolved
  ) {
    resolved = (
      resolved as { [bindContext]: (context: unknown) => CacheService }
    )[bindContext](context);
  }
  return resolved as CacheService;
}

export async function readCache(
  cache: CacheService,
  key: string,
  context: unknown,
): Promise<{ hit: true; value: unknown } | null> {
  try {
    const [value, error] = await cache.get({ key }, context);
    if (error !== null) {
      return null;
    }
    if (value !== null && value.hit) {
      return { hit: true, value: value.value };
    }
    return null;
  } catch {
    return null;
  }
}

export async function writeCache(
  cache: CacheService,
  key: string,
  value: unknown,
  context: unknown,
): Promise<void> {
  try {
    await cache.add({ key, value }, context);
  } catch {
    return;
  }
}

export async function invalidateCache(
  cache: CacheService,
  key: string,
  context: unknown,
): Promise<Result<void, unknown>> {
  try {
    const [, error] = await cache.invalidateByKey({ key }, context);
    if (error !== null) {
      return result.error(error);
    }
    return result.ok(undefined);
  } catch (error) {
    return result.error(error);
  }
}
