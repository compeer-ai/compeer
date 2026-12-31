import { inject } from "@compeer-ai/core/inject";
import {
  createRepository,
  createRepositorySchemas,
} from "@compeer-ai/core/repository";
import { eq } from "drizzle-orm";
import * as v from "valibot";
import { databaseContextSchema } from "@/schemas/databaseContextSchema";
import { githubRepositories } from "@/tables";

export const githubRepositoryRepository = inject({
  context: databaseContextSchema,
})(function ({ context }) {
  const db = context.require("db");
  const repositorySchemas = createRepositorySchemas(githubRepositories);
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
