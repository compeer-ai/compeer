import { createRepositorySchemas } from "@compeer-ai/framework";
import * as v from "valibot";
import { instances } from "@/utilities/tables";

const { insertSchema, selectSchema } = createRepositorySchemas(instances);
export const instanceInsertSchema = v.object({
  name: v.pipe(insertSchema.entries.name, v.minLength(1)),
});

export const instanceSelectSchema = v.object({
  ...selectSchema.entries,
  id: v.pipe(selectSchema.entries.id, v.uuid()),
});
