import * as v from "valibot";
import { databaseContextSchema } from "@/schemas/databaseContextSchema";
import { workerCacheSchema } from "@/schemas/workerCacheSchema";

export const serverContextSchema = v.object({
  ...databaseContextSchema.entries,
  ...workerCacheSchema.entries,
  githubAuthorization: v.optional(v.string()),
  githubOidcRepository: v.optional(v.string()),
});
