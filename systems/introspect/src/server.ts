import { createServer } from "@compeer-ai/framework";
import { createIntrospectionContext } from "@/context/introspectionContext";
import type { IntrospectionStorage } from "@/models/introspectionStorage";
import { introspectionExposedService } from "@/services/introspectionExposedService";

export function createIntrospectServer(storage?: IntrospectionStorage) {
  return createServer({ introspectionExposedService }, {
    context: function () {
      return createIntrospectionContext(storage);
    },
  });
}

export const server = createIntrospectServer();
