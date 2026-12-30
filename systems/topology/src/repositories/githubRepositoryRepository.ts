import {
  createRepository,
  createRepositorySchemas,
  inject,
} from "@compeer-ai/framework";
import { eq } from "drizzle-orm";
import * as v from "valibot";
import { databaseContextSchema } from "@/schemas/databaseContextSchema";
import { githubRepositories } from "@/tables";

const repositorySchemas = createRepositorySchemas(githubRepositories);

export const githubRepositoryRepository = inject({
  context: databaseContextSchema,
})(function ({ context }) {
  const db = context.require("db");
  return createRepository({ table: githubRepositories, db })(function ({
    query,
    result,
  }) {
    return {
      findByGithubId: query(
        v.pick(repositorySchemas.selectSchema, ["githubRepositoryId"]),
      )(async function ({ db, table }, { githubRepositoryId }) {
        const [firstRow] = await db
          .select()
          .from(table)
          .where(eq(table.githubRepositoryId, githubRepositoryId));
        return result.ok(firstRow);
      }),
      findByFullName: query(
        v.pick(repositorySchemas.selectSchema, ["fullName"]),
      )(async function ({ db, table }, { fullName }) {
        const [firstRow] = await db
          .select()
          .from(table)
          .where(eq(table.fullName, fullName));
        return result.ok(firstRow);
      }),
      upsert: query(
        v.pick(repositorySchemas.insertSchema, [
          "githubRepositoryId",
          "installationId",
          "owner",
          "name",
          "fullName",
          "defaultBranch",
          "workingDirectories",
          "webhookId",
        ]),
      )(async function ({ db, table }, input) {
        const [existing] = await db
          .select()
          .from(table)
          .where(eq(table.githubRepositoryId, input.githubRepositoryId));
        if (existing) {
          const [updated] = await db
            .update(table)
            .set({
              installationId: input.installationId,
              owner: input.owner,
              name: input.name,
              fullName: input.fullName,
              defaultBranch: input.defaultBranch,
              workingDirectories: input.workingDirectories,
              webhookId: input.webhookId,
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
