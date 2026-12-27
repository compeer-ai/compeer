import { createContext, createServer } from "@compeer-ai/framework";
import { introspectionStorageSchema } from "@/schemas/introspectionStorageSchema";
import { introspectionExposedService } from "@/services/introspectionExposedService";

export const server = createServer({ introspectionExposedService }, {
  context: function () {
    return createContext(introspectionStorageSchema);
  },
});
