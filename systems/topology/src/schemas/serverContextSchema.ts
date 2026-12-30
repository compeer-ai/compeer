import * as v from "valibot";
import { databaseContextSchema } from "@/schemas/databaseContextSchema";

export const serverContextSchema = v.object({
  ...databaseContextSchema.entries,
  githubAuthorization: v.optional(v.string()),
  githubOidcRepository: v.optional(v.string()),
});
