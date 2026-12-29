import { createService, inject } from "@compeer-ai/framework";
import * as v from "valibot";
import { introspectionStorageSchema } from "@/schemas/introspectionStorageSchema";

export const keyValueService = inject({ context: introspectionStorageSchema })(
  function ({ context }) {
    return createService()(function ({ layer, result }) {
      return {
        put: layer({
          input: v.object({ key: v.string(), value: v.string() }),
        })(async function ({ key, value }) {
          const storage = context.get("introspectionStorage");
          if (!storage) {
            return result.error("Introspection storage is not configured");
          }
          try {
            await storage.put(key, value);
            return result.ok(undefined);
          } catch {
            return result.error("Unable to store introspection");
          }
        }),
      };
    });
  },
);
