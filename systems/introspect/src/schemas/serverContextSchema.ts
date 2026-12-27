import * as v from "valibot";
import { libsqlAdminContextSchema } from "@/schemas/libsqlAdminContextSchema";
import { tenantContextSchema } from "@/schemas/tenantContextSchema";
import { introspectionStorageSchema } from "@/schemas/introspectionStorageSchema";

export const serverContextSchema = v.object({
  ...tenantContextSchema.entries,
  ...libsqlAdminContextSchema.entries,
  ...introspectionStorageSchema.entries,
});
