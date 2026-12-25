import { createExposedService } from "@compeer-ai/framework";
import * as v from "valibot";
import { tenantMiddleware } from "@/middleware/tenantMiddleware";
import { introspectionRepository } from "@/repositories/introspectionRepository";
import {
  introspectionInsertSchema,
  introspectionSelectSchema,
} from "@/schemas/introspectionSchema";
import { paginationSchema } from "@/schemas/paginationSchema";

export const introspectionService = createExposedService({
  middleware: [tenantMiddleware],
  repositories: { introspectionRepository },
})(function ({ layer, result }) {
  return {
    create: layer({
      input: introspectionInsertSchema,
      output: v.object({ row: introspectionSelectSchema }),
    })(async function (input, { repositories }) {
      const [row, error] = introspectionService;
      await repositories.introspectionRepository.createRecord(input);
      if (error !== null) {
        return result.internalServerError(error);
      }
      return result.ok({ row });
    }),
    readAll: layer({
      input: paginationSchema,
      output: v.object({ rows: v.array(introspectionSelectSchema) }),
    })(async function (input, { repositories }) {
      const [rows, queryError] =
        await repositories.introspectionRepository.readPage(input);
      if (queryError !== null) {
        return result.internalServerError(queryError);
      }
      return result.ok({ rows });
    }),
    readById: layer({
      input: v.object({ id: v.pipe(v.string(), v.minLength(1)) }),
      output: v.object({ row: v.nullable(introspectionSelectSchema) }),
    })(async function (input, { repositories }) {
      const [row, queryError] =
        await repositories.introspectionRepository.findById(input);
      if (queryError !== null) {
        return result.internalServerError(queryError);
      }
      return result.ok({ row: row ?? null });
    }),
  };
});
