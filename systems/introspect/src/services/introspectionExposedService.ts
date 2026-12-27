import { randomUUID } from "node:crypto";
import {
  createExposedService,
  createMiddleware,
  inject,
} from "@compeer-ai/framework";
import * as v from "valibot";
import { introspectionStorageSchema } from "@/schemas/introspectionStorageSchema";
import { topologySchema } from "@/schemas/topologySchema";

const storageMiddleware = inject({ context: introspectionStorageSchema })(
  function ({ context }) {
    return createMiddleware({ context })(function ({ context, middlewareResult, next }) {
      if (!context.get("introspectionStorage")) {
        return middlewareResult.internalServerError("Introspection storage is not configured");
      }
      next();
    });
  },
);

export const introspectionExposedService = createExposedService({
  middleware: [storageMiddleware],
})(function ({ layer, result }) {
  return {
    create: layer({
      input: topologySchema,
      output: v.object({ id: v.string() }),
    })(async function (topology, { context }) {
      const id = randomUUID();
      try {
        await context.require("introspectionStorage").put(id, JSON.stringify(topology));
        return result.ok({ id });
      } catch {
        return result.internalServerError("Unable to store introspection");
      }
    }),
  };
});
