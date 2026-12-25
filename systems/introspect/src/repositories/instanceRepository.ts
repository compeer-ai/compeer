import { createRepository, inject } from "@compeer-ai/framework";
import { tenantContextSchema } from "@/schemas/tenantContextSchema";
import { instances } from "@/utilities/tables";

export const instanceRepository = inject({ context: tenantContextSchema })(
  function ({ context }) {
    const db = context.require("db");
    return createRepository({ table: instances, db });
  },
);
