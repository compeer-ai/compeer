import { randomUUID } from "node:crypto";
import { createExposedService } from "@compeer-ai/framework";
import * as v from "valibot";
import { topologySchema } from "@/schemas/topologySchema";
import { keyValueService } from "@/services/keyValueService";

export const introspectionExposedService = createExposedService({
  services: { keyValueService },
})(function ({ layer, result }) {
  return {
    create: layer({
      input: topologySchema,
      output: v.object({ id: v.string() }),
    })(async function (topology, { services }) {
      const id = randomUUID();
      const [, error] = await services.keyValueService.put({
        key: id,
        value: JSON.stringify(topology),
      });
      if (error !== null) {
        return result.internalServerError(error);
      }
      return result.ok({ id });
    }),
  };
});
