import * as v from "valibot";
import { bindContext } from "./dependencies";
import { injected, type Injected } from "./inject";
import {
  createInterface,
  type ServicesInterfaceService,
} from "./servicesInterface";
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

export type CacheService = ServicesInterfaceService<typeof cacheInterface>;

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

type BoundCache = {
  [bindContext]: (context: unknown) => CacheService;
};

function isBoundCache(value: unknown): value is BoundCache {
  if (v.is(v.function(), value)) {
    return bindContext in value;
  }
  if (v.is(v.record(v.string(), v.unknown()), value)) {
    return bindContext in value;
  }
  return false;
}

export function cache(
  cacheOption: CacheOption | undefined,
  context: unknown,
): CacheService | undefined {
  if (cacheOption === undefined) {
    return undefined;
  }
  let resolved: unknown = cacheOption;
  if (v.is(v.function(), cacheOption) && injected in cacheOption) {
    resolved = (cacheOption as Injected<unknown, CacheService>)(context);
  }
  if (isBoundCache(resolved)) {
    resolved = resolved[bindContext](context);
  }
  return resolved as CacheService;
}
