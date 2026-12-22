import { createService } from "@compeer-ai/framework";
import * as v from "valibot";
import { introspectionRepository } from "../repositories/introspectionRepository";

type JsonValue =
  null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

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

const paginationNumber = v.pipe(
  v.string(),
  v.regex(/^\d+$/),
  v.transform(Number),
  v.number(),
  v.safeInteger(),
);

export const introspectionService = createService({
  repositories: { introspectionRepository },
})(function ({ layer, result, repositories: { introspectionRepository } }) {
  return {
    create: layer(
      v.object({
        ...introspectionRepository.insertSchema.entries,
        id: v.optional(v.pipe(v.string(), v.minLength(1))),
        version: v.literal(1),
        value: v.nonNullable(jsonValue),
      }),
    )(async function ({ utilities, repositories, ...values }) {
      return result.ok(await introspectionRepository.create(values));
    }),
    readAll: layer(
      v.object({
        limit: v.pipe(paginationNumber, v.minValue(1)),
        offset: paginationNumber,
      }),
    )(async function ({ limit, offset }) {
      return introspectionRepository.readPage({ limit, offset });
    }),
    readById: layer(v.object({ id: v.pipe(v.string(), v.minLength(1)) }))(
      async function ({ id }) {
        return introspectionRepository.findById({ id });
      },
    ),
  };
});
