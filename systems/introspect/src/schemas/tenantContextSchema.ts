import * as v from "valibot";
import { tenantIdSchema } from "@/schemas/tenantIdSchema";
import type { Database } from "@/utilities/database";

export const tenantContextSchema = v.object({
  tenantId: tenantIdSchema,
  db: v.custom<Database>(function (value) {
    return value !== null && typeof value === "object" && "$client" in value;
  }),
});
