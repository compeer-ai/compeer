import { createRepositorySchemas } from "@compeer-ai/framework";
import * as v from "valibot";
import type { JsonValue } from "@/models/jsonValue";
import { introspections } from "@/utilities/tables";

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
const schemas = createRepositorySchemas(introspections);
export const introspectionInsertSchema = v.object({
  ...schemas.insertSchema.entries,
  id: v.optional(v.pipe(v.string(), v.minLength(1))),
  version: v.literal(1),
  value: v.nonNullable(jsonValue),
  timestamp: v.optional(v.date()),
});
export const introspectionSelectSchema = v.object({
  ...schemas.selectSchema.entries,
  version: v.literal(1),
  value: v.unknown(),
});
