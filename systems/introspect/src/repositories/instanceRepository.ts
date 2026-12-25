import { createRepository, inject } from "@compeer-ai/framework";
import { instanceInsertSchema } from "@/schemas/instanceSchema";
import { tenantContextSchema } from "@/schemas/tenantContextSchema";
import { instances } from "@/utilities/tables";

export const instanceRepository = inject({ context: tenantContextSchema })(
  function ({ context }) {
    const db = context.require("db");
    return createRepository({ table: instances, db })(function ({ query, result }) {
      return {
        createRecord: query(instanceInsertSchema)(async function (
          { db, table },
          input,
        ) {
          const [row] = await db.insert(table).values(input).returning();
          if (!row) {
            return result.error("Failed to create instance");
          }
          return result.ok(row);
        }),
      };
    });
  },
);
