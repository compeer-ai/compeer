import { inject } from "@compeer-ai/core/inject";
import {
  createRepository,
  createRepositorySchemas,
} from "@compeer-ai/core/repository";
import { and, eq } from "drizzle-orm";
import * as v from "valibot";
import { databaseContextSchema } from "@/schemas/databaseContextSchema";
import { topologies } from "@/tables";

export const topologyRepository = inject({
  context: databaseContextSchema,
})(function ({ context }) {
  const db = context.require("db");
  const repositorySchemas = createRepositorySchemas(topologies);
  return createRepository({ table: topologies, db })(function ({
    query,
    result,
  }) {
    return {
      findByOwnerNameRevision: query(
        v.pick(repositorySchemas.selectSchema, ["owner", "name", "revision"]),
      )(async function ({ db, table }, { owner, name, revision }) {
        const [firstRow] = await db
          .select()
          .from(table)
          .where(
            and(
              eq(table.owner, owner),
              eq(table.name, name),
              eq(table.revision, revision),
            ),
          );
        return result.ok(firstRow);
      }),
      upsert: query(
        v.pick(repositorySchemas.insertSchema, [
          "owner",
          "name",
          "revision",
          "topology",
        ]),
      )(async function ({ db, table }, input) {
        const [existing] = await db
          .select()
          .from(table)
          .where(
            and(
              eq(table.owner, input.owner),
              eq(table.name, input.name),
              eq(table.revision, input.revision),
            ),
          );
        if (existing) {
          const [updated] = await db
            .update(table)
            .set({
              topology: input.topology,
              updatedAt: new Date(),
            })
            .where(eq(table.id, existing.id))
            .returning();
          return result.ok(updated);
        }
        const [inserted] = await db.insert(table).values(input).returning();
        return result.ok(inserted);
      }),
    };
  });
});
