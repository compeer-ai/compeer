import { createRepository, inject } from "@compeer-ai/framework";
import { eq } from "drizzle-orm";
import * as v from "valibot";
import { databaseContextSchema } from "@/schemas/databaseContextSchema";
import { githubRepositories } from "@/tables";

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
        v.object({ id: v.pipe(v.string(), v.minLength(1)) }),
      )(async function ({ db, table }, { id }) {
        const [firstRow] = await db
          .select()
          .from(table)
          .where(eq(table.githubRepositoryId, id));
        return result.ok(firstRow);
      }),
      findByFullName: query(
        v.object({ fullName: v.pipe(v.string(), v.minLength(1)) }),
      )(async function ({ db, table }, { fullName }) {
        const [firstRow] = await db
          .select()
          .from(table)
          .where(eq(table.fullName, fullName));
        return result.ok(firstRow);
      }),
      upsert: query(
        v.object({
          githubRepositoryId: v.pipe(v.string(), v.minLength(1)),
          installationId: v.pipe(v.string(), v.minLength(1)),
          owner: v.pipe(v.string(), v.minLength(1)),
          name: v.pipe(v.string(), v.minLength(1)),
          fullName: v.pipe(v.string(), v.minLength(1)),
          defaultBranch: v.pipe(v.string(), v.minLength(1)),
          workingDirectories: v.pipe(v.array(v.string()), v.minLength(1)),
          webhookId: v.optional(v.pipe(v.string(), v.minLength(1))),
        }),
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
