import * as v from "valibot";
import { libsqlAdminContextSchema } from "@/schemas/libsqlAdminContextSchema";
import { tenantContextSchema } from "@/schemas/tenantContextSchema";

export const serverContextSchema = v.object({
  ...tenantContextSchema.entries,
  ...libsqlAdminContextSchema.entries,
});
