import { createExposedService } from "@compeer-ai/framework";
import * as v from "valibot";
import { tenantMiddleware } from "@/middlewares/tenantMiddleware";
import { instanceRepository } from "@/repositories/instanceRepository";
import { instanceInsertSchema } from "@/schemas/instanceSchema";

export const instanceExposedService = createExposedService({
  middleware: [tenantMiddleware],
  repositories: { instanceRepository },
})(function ({ layer, result }) {
  return {
    create: layer({
      input: instanceInsertSchema,
      output: v.object({ value: v.unknown() }),
    })(async function (input, { repositories }) {
      const value = await repositories.instanceRepository.create(input);
      return result.ok({ value });
    }),
  };
});
