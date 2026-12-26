import * as v from "valibot";
import { tenantContextSchema } from "@/schemas/tenantContextSchema";

export const serverContextSchema = v.object({
  ...tenantContextSchema.entries,
});
