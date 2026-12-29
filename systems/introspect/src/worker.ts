import { createServer } from "@compeer-ai/entrypoints/server";
import { createContext } from "@compeer-ai/framework";
import type { IntrospectionStorage } from "@/models/introspectionStorage";
import { introspectionStorageSchema } from "@/schemas/introspectionStorageSchema";
import { introspectionExposedService } from "@/services/introspectionExposedService";

export default {
  fetch: function (
    request: Request,
    env?: { INTROSPECTIONS?: IntrospectionStorage },
  ) {
    const server = createServer(
      { introspectionExposedService },
      {
        context: function () {
          const context = createContext(introspectionStorageSchema);
          if (env?.INTROSPECTIONS) {
            context.set("introspectionStorage", env.INTROSPECTIONS);
          }
          return context;
        },
      },
    );
    return server.fetch(request);
  },
};
