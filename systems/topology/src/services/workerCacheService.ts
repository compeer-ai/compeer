import { cacheInterface } from "@compeer-ai/core/cache";
import { inject } from "@compeer-ai/core/inject";
import { createService } from "@compeer-ai/core/service";
import { workerCacheSchema } from "@/schemas/workerCacheSchema";

export const workerCacheService = inject({ context: workerCacheSchema })(
  function ({ context }) {
    return createService({
      implements: cacheInterface,
    })(function ({ implement, result }) {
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
            const cache = context.get("workerCache");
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
            const cache = context.get("workerCache");
            if (!cache) {
              return result.ok(false);
            }
            const request = createCacheRequest(key);
            const existing = await cache.match(request);
            if (existing) {
              return result.ok(false);
            }
            const serialized = JSON.stringify(value);
            const response = new Response(
              serialized === undefined ? "null" : serialized,
              {
                headers: { "Content-Type": "application/json" },
              },
            );
            await cache.put(request, response);
            return result.ok(true);
          } catch {
            return result.ok(false);
          }
        }),
        invalidateByKey: implement.invalidateByKey(async function ({ key }) {
          try {
            const cache = context.get("workerCache");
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
  },
);
