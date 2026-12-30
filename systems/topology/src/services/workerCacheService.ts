import { cacheInterface, createService } from "@compeer-ai/framework";

type WorkerCache = {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
  delete(request: Request): Promise<boolean>;
};

type WorkerCacheStorage = {
  default?: WorkerCache;
  open?: (name: string) => Promise<WorkerCache>;
};

export const workerCacheService = createService({
  implements: cacheInterface,
})(function ({ implement, result }) {
  async function resolveWorkerCache(): Promise<WorkerCache | undefined> {
    const storage = (globalThis as { caches?: WorkerCacheStorage }).caches;
    if (!storage) {
      return undefined;
    }
    if (storage.default) {
      return storage.default;
    }
    if (typeof storage.open === "function") {
      return await storage.open("compeer-topology");
    }
    return undefined;
  }

  function createCacheRequest(key: string): Request {
    return new Request(
      `https://compeer-topology-cache.internal/${encodeURIComponent(key)}`,
      {
        method: "GET",
      },
    );
  }

  return {
    get: implement.get(async function ({ key }) {
      try {
        const cache = await resolveWorkerCache();
        if (!cache) {
          return result.ok({ hit: false });
        }
        const response = await cache.match(createCacheRequest(key));
        if (!response) {
          return result.ok({ hit: false });
        }
        const value: unknown = await response.clone().json();
        return result.ok({ hit: true, value });
      } catch {
        return result.ok({ hit: false });
      }
    }),
    add: implement.add(async function ({ key, value }) {
      try {
        const cache = await resolveWorkerCache();
        if (!cache) {
          return result.ok(false);
        }
        const request = createCacheRequest(key);
        const existing = await cache.match(request);
        if (existing) {
          return result.ok(false);
        }
        const serialized = JSON.stringify(value);
        await cache.put(
          request,
          new Response(serialized === undefined ? "null" : serialized, {
            headers: { "Content-Type": "application/json" },
          }),
        );
        return result.ok(true);
      } catch {
        return result.ok(false);
      }
    }),
    invalidateByKey: implement.invalidateByKey(async function ({ key }) {
      try {
        const cache = await resolveWorkerCache();
        if (!cache) {
          return result.ok(false);
        }
        return result.ok(await cache.delete(createCacheRequest(key)));
      } catch {
        return result.ok(false);
      }
    }),
  };
});
