import { createContext, createServer } from "@compeer-ai/framework";
import { introspectionStorageSchema } from "@/schemas/introspectionStorageSchema";
import type { IntrospectionStorage } from "@/models/introspectionStorage";
import { introspectionExposedService } from "@/services/introspectionExposedService";

function createIntrospectServer(storage?: IntrospectionStorage) {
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

export const server = {
  ...createIntrospectServer(),
  fetchWithStorage: function (request: Request, storage: IntrospectionStorage) {
    return createIntrospectServer(storage).fetch(request);
  },
};
