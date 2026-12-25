import { createRepositorySchemas } from "@compeer-ai/framework";
import * as v from "valibot";
import { instances } from "@/utilities/tables";

const schemas = createRepositorySchemas(instances);
export const instanceInsertSchema = v.object({
  name: v.pipe(schemas.insertSchema.entries.name, v.minLength(1)),
});

export const instanceSelectSchema = v.object({
  ...schemas.selectSchema.entries,
  id: v.pipe(schemas.selectSchema.entries.id, v.uuid()),
});
