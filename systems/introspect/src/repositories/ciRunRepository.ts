import { createRepository, inject } from "@compeer-ai/framework";
import { asc, eq } from "drizzle-orm";
import * as v from "valibot";
import { tenantContextSchema } from "@/schemas/tenantContextSchema";
import { ciRuns } from "@/utilities/tables";

export const ciRunRepository = inject({ context: tenantContextSchema })(
  function ({ context }) {
    const db = context.require("db");
    return createRepository({ table: ciRuns, db })(function ({
      query,
      result,
    }) {
      return {
        readPage: query(
          v.object({
            limit: v.pipe(v.number(), v.integer(), v.minValue(1)),
            offset: v.pipe(v.number(), v.integer(), v.minValue(0)),
          }),
        )(async function ({ db, table }, { limit, offset }) {
          const rows = await db
            .select()
            .from(table)
            .orderBy(asc(table.timestamp), asc(table.id))
            .limit(limit)
            .offset(offset);
          return result.ok(rows);
        }),
        findById: query(v.object({ id: v.pipe(v.string(), v.minLength(1)) }))(
          async function ({ db, table }, { id }) {
            const rows = await db
              .select()
              .from(table)
              .where(eq(table.id, id))
              .limit(1);
            return result.ok(rows[0]);
          },
        ),
      };
    });
  },
);
