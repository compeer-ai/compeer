import { createExposedService } from "@compeer-ai/framework";
import * as v from "valibot";
import { tenantMiddleware } from "@/middlewares/tenantMiddleware";
import { ciRunRepository } from "@/repositories/ciRunRepository";
import { paginationSchema } from "@/schemas/paginationSchema";

const recordSchema = v.object({
  id: v.string(),
  url: v.string(),
  sourceSystem: v.picklist(["GITHUB", "GITLAB", "BITBUCKET"]),
  timestamp: v.date(),
});

export const ciRunExposedService = createExposedService({
  middleware: [tenantMiddleware],
  repositories: { ciRunRepository },
})(function ({ layer, result }) {
  return {
    create: layer({
      input: v.object({
        id: v.optional(v.pipe(v.string(), v.minLength(1))),
        url: v.pipe(v.string(), v.minLength(1)),
        sourceSystem: recordSchema.entries.sourceSystem,
        timestamp: v.optional(v.date()),
      }),
      output: v.object({ value: v.unknown() }),
    })(async function (input, { repositories }) {
      const value = await repositories.ciRunRepository.create(input);
      return result.ok({ value });
    }),
    readAll: layer({
      input: paginationSchema,
      output: v.object({ rows: v.array(recordSchema) }),
    })(async function (input, { repositories }) {
      const [rows, queryError] =
        await repositories.ciRunRepository.readPage(input);
      if (queryError !== null) {
        return result.internalServerError(queryError);
      }
      return result.ok({ rows });
    }),
    readById: layer({
      input: v.object({ id: v.pipe(v.string(), v.minLength(1)) }),
      output: v.object({ row: v.nullable(recordSchema) }),
    })(async function (input, { repositories }) {
      const [row, queryError] =
        await repositories.ciRunRepository.findById(input);
      if (queryError !== null) {
        return result.internalServerError(queryError);
      }
      return result.ok({ row: row ?? null });
    }),
  };
});
