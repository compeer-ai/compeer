import { createExposedService } from "@compeer-ai/framework";
import * as v from "valibot";
import { ciRunRepository } from "@/repositories/ciRunRepository";
import { paginationSchema } from "@/schemas/paginationSchema";

export const ciRunService = createExposedService()(function ({
  layer,
  result,
}) {
  return {
    create: layer({
      input: v.object({
        ...ciRunRepository.insertSchema.entries,
        id: v.optional(v.pipe(v.string(), v.minLength(1))),
        url: v.pipe(v.string(), v.minLength(1)),
        timestamp: v.optional(v.date()),
      }),
      output: v.object({ value: v.unknown() }),
    })(async function ({ id, url, sourceSystem, timestamp }) {
      return result.ok({
        value: await ciRunRepository.create({
          id,
          url,
          sourceSystem,
          timestamp,
        }),
      });
    }),
    readAll: layer({
      input: paginationSchema,
      output: v.object({ rows: v.array(ciRunRepository.selectSchema) }),
    })(async function ({ limit, offset }) {
      const [rows, error] = await ciRunRepository.readPage({ limit, offset });
      if (error !== null) {
        return result.internalServerError(error);
      }
      return result.ok({ rows });
    }),
    readById: layer({
      input: v.object({ id: v.pipe(v.string(), v.minLength(1)) }),
      output: v.object({ row: v.nullable(ciRunRepository.selectSchema) }),
    })(async function ({ id }) {
      const [row, error] = await ciRunRepository.findById({ id });
      if (error !== null) {
        return result.internalServerError(error);
      }
      return result.ok({ row: row ?? null });
    }),
  };
});
