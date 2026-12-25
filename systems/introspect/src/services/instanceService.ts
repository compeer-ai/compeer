import { createExposedService } from "@compeer-ai/framework";
import * as v from "valibot";
import { tenantMiddleware } from "@/middleware/tenantMiddleware";
import { instanceRepository } from "@/repositories/instanceRepository";
import { instanceInsertSchema, instanceSelectSchema } from "@/schemas/instanceSchema";

export const instanceService = createExposedService({
  middleware: [tenantMiddleware],
  repositories: { instanceRepository },
})(function ({ layer, result }) {
  return {
    create: layer({
      input: instanceInsertSchema,
      output: v.object({ row: instanceSelectSchema }),
    })(async function (input, { repositories }) {
      const [row, error] = await repositories.instanceRepository.createRecord(input);
      if (error !== null) {
        return result.internalServerError(error);
      }
      return result.ok({ row });
    }),
  };
});
