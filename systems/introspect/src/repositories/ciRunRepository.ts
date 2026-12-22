import { createRepository } from "@compeer-ai/framework";
import { asc, eq } from "drizzle-orm";
import * as v from "valibot";
import { createDatabase } from "../utilities/database";
import { ciRuns } from "../utilities/tables";

export function createCiRunRepository(db: ReturnType<typeof createDatabase>) {
  return createRepository({ db, table: ciRuns })(function ({ query, result }) {
    return {
      readPage: query(
        v.object({
          limit: v.pipe(v.number(), v.integer(), v.minValue(1)),
          offset: v.pipe(v.number(), v.integer(), v.minValue(0)),
        }),
      )(async function ({ db, table, limit, offset }) {
        const rows = await db
          .select()
          .from(table)
          .orderBy(asc(table.timestamp), asc(table.id))
          .limit(limit)
          .offset(offset);
        return result.ok(rows);
      }),
      findById: query(v.object({ id: v.pipe(v.string(), v.minLength(1)) }))(
        async function ({ db, table, id }) {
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
}

export const ciRunRepository = createCiRunRepository(
  createDatabase(
    process.env.TURSO_DATABASE_URL ?? "file:local.db",
    process.env.TURSO_AUTH_TOKEN,
  ),
);
