import { inject } from "@compeer-ai/core/inject";
import {
  createRepository,
  createRepositorySchemas,
} from "@compeer-ai/core/repository";
import { eq } from "drizzle-orm";
import * as v from "valibot";
import { databaseContextSchema } from "@/schemas/databaseContextSchema";
import { githubInstallations } from "@/tables";

export const githubInstallationRepository = inject({
  context: databaseContextSchema,
})(function ({ context }) {
  const db = context.require("db");
  const installationSchemas = createRepositorySchemas(githubInstallations);
  return createRepository({ table: githubInstallations, db })(function ({
    query,
    result,
  }) {
    return {
      findById: query(v.pick(installationSchemas.selectSchema, ["id"]))(
        async function ({ db, table }, { id }) {
          const [firstRow] = await db
            .select()
            .from(table)
            .where(eq(table.id, id));
          return result.ok(firstRow);
        },
      ),
      findByGithubId: query(
        v.pick(installationSchemas.selectSchema, ["githubInstallationId"]),
      )(async function ({ db, table }, { githubInstallationId }) {
        const [firstRow] = await db
          .select()
          .from(table)
          .where(eq(table.githubInstallationId, githubInstallationId));
        return result.ok(firstRow);
      }),
      upsert: query(
        v.pick(installationSchemas.insertSchema, [
          "githubInstallationId",
          "accountId",
          "accountLogin",
          "accountType",
        ]),
      )(async function ({ db, table }, input) {
        const [existing] = await db
          .select()
          .from(table)
          .where(eq(table.githubInstallationId, input.githubInstallationId));
        if (existing) {
          const [updated] = await db
            .update(table)
            .set({
              accountId: input.accountId,
              accountLogin: input.accountLogin,
              accountType: input.accountType,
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
