import { createContext, createServer } from "@compeer-ai/framework";
import { introspectionStorageSchema } from "@/schemas/introspectionStorageSchema";
import type { IntrospectionStorage } from "@/schemas/introspectionStorageSchema";
import { introspectionExposedService } from "@/services/introspectionExposedService";

export function createIntrospectServer(storage?: IntrospectionStorage) {
  return createServer({ introspectionExposedService }, {
    context: function () {
      const context = createContext(introspectionStorageSchema);
      if (storage) {
        context.set("introspectionStorage", storage);
      }
      return context;
    },
  });
}

export const server = createIntrospectServer();
