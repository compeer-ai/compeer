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

const cacheKeySchema = v.pipe(
  v.unknown(),
  v.stringifyJson({
    replacer: function (_key: string, value: unknown) {
      if (v.is(v.array(v.unknown()), value)) {
        return value;
      }
      if (v.is(v.date(), value)) {
        return value;
      }
      if (v.is(v.record(v.string(), v.unknown()), value)) {
        const record = value as Record<string, unknown>;
        const sorted: Record<string, unknown> = {};
        const keys = Object.keys(record)
          .filter(function (key) {
            return record[key] !== undefined;
          })
          .sort();
        for (const key of keys) {
          sorted[key] = record[key];
        }
        return sorted;
      }
      if (v.is(v.bigint(), value)) {
        return value.toString();
      }
      return value;
    },
  }),
);

export function cacheKeyFromInput(input: unknown): string {
  const parsed = v.safeParse(cacheKeySchema, input);
  if (!parsed.success) {
    return String(input);
  }
  return parsed.output;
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
