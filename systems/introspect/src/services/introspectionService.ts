import { createExposedService } from "@compeer-ai/framework";
import * as v from "valibot";
import type { JsonValue } from "@/models/jsonValue";
import { introspectionRepository } from "@/repositories/introspectionRepository";
import { paginationSchema } from "@/schemas/paginationSchema";

const jsonValue: v.GenericSchema<JsonValue> = v.lazy(function () {
  return v.union([
    v.null(),
    v.boolean(),
    v.pipe(v.number(), v.finite()),
    v.string(),
    v.array(jsonValue),
    v.record(v.string(), jsonValue),
  ]);
});
const recordSchema = v.object({
  ...introspectionRepository.selectSchema.entries,
  value: v.unknown(),
});

export const introspectionService = createExposedService()(function ({
  layer,
  result,
}) {
  return {
    create: layer({
      input: v.object({
        ...introspectionRepository.insertSchema.entries,
        id: v.optional(v.pipe(v.string(), v.minLength(1))),
        version: v.literal(1),
        value: v.nonNullable(jsonValue),
        timestamp: v.optional(v.date()),
      }),
      output: v.object({ value: v.unknown() }),
    })(async function ({ id, version, value, timestamp }) {
      return result.ok({
        value: await introspectionRepository.create({
          id,
          version,
          value,
          timestamp,
        }),
      });
    }),
    readAll: layer({
      input: paginationSchema,
      output: v.object({ rows: v.array(recordSchema) }),
    })(async function ({ limit, offset }) {
      const [rows, error] = await introspectionRepository.readPage({
        limit,
        offset,
      });
      if (error !== null) {
        return result.internalServerError(error);
      }
      return result.ok({ rows });
    }),
    readById: layer({
      input: v.object({ id: v.pipe(v.string(), v.minLength(1)) }),
      output: v.object({ row: v.nullable(recordSchema) }),
    })(async function ({ id }) {
      const [row, error] = await introspectionRepository.findById({ id });
      if (error !== null) {
        return result.internalServerError(error);
      }
      return result.ok({ row: row ?? null });
    }),
  };
});
