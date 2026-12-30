import * as v from "valibot";
import { databaseContextSchema } from "@/schemas/databaseContextSchema";
import { introspectionStorageSchema } from "@/schemas/introspectionStorageSchema";

export const serverContextSchema = v.object({
  ...introspectionStorageSchema.entries,
  ...databaseContextSchema.entries,
  githubAuthorization: v.optional(v.string()),
  githubOidcRepository: v.optional(v.string()),
});
