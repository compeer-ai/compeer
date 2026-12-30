import * as v from "valibot";
import { databaseContextSchema } from "@/schemas/databaseContextSchema";
import { introspectionStorageSchema } from "@/schemas/introspectionStorageSchema";

export const serverContextSchema = v.object({
  ...introspectionStorageSchema.entries,
  ...databaseContextSchema.entries,
  githubWebhookRawBody: v.optional(v.string()),
  githubWebhookSignature: v.optional(v.string()),
  githubWebhookEvent: v.optional(v.string()),
  githubWebhookDelivery: v.optional(v.string()),
});
