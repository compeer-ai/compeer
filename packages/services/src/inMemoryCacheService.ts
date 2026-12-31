import { cacheInterface, type CacheService } from "@compeer-ai/core/cache";
import { createService } from "@compeer-ai/core/service";

export const inMemoryCacheService: CacheService = createService({
  implements: cacheInterface,
})(function ({ implement, result }) {
  const entries = new Map<string, unknown>();
  return {
    get: implement.get(function ({ key }) {
      if (!entries.has(key)) {
        return result.ok({ hit: false });
      }
      return result.ok({ hit: true, value: entries.get(key) });
    }),
    add: implement.add(function ({ key, value }) {
      if (entries.has(key)) {
        return result.ok(false);
      }
      entries.set(key, value);
      return result.ok(true);
    }),
    invalidateByKey: implement.invalidateByKey(function ({ key }) {
      return result.ok(entries.delete(key));
    }),
  };
});
