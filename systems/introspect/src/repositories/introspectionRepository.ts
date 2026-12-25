import { createRepository, inject } from "@compeer-ai/framework";
import { asc, eq } from "drizzle-orm";
import * as v from "valibot";
import { introspectionInsertSchema } from "@/schemas/introspectionSchema";
import { tenantContextSchema } from "@/schemas/tenantContextSchema";
import { introspections } from "@/utilities/tables";

export const introspectionRepository = inject({ context: tenantContextSchema })(
  function ({ context }) {
    const db = context.require("db");
    return createRepository({ table: introspections, db })(function ({
      query,
      result,
    }) {
      return {
        createRecord: query(introspectionInsertSchema)(async function (
          { db, table },
          { id, version, value, timestamp },
        ) {
          const [row] = await db
            .insert(table)
            .values({ id, version, value, timestamp })
            .returning();
          if (!row) {
            return result.error("Failed to create introspection");
          }
          return result.ok(row);
        }),
        readPage: query(
          v.object({
            limit: v.pipe(v.number(), v.safeInteger(), v.minValue(1)),
            offset: v.pipe(v.number(), v.safeInteger(), v.minValue(0)),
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
            const [row] = await db
              .select()
              .from(table)
              .where(eq(table.id, id))
              .limit(1);
            return result.ok(row);
          },
        ),
      };
    });
  },
);
