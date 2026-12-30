import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const githubInstallations = sqliteTable("github_installations", {
  id: text("id")
    .primaryKey()
    .$defaultFn(function () {
      return crypto.randomUUID();
    }),
  githubInstallationId: text("github_installation_id").notNull().unique(),
  accountId: text("account_id").notNull(),
  accountLogin: text("account_login").notNull(),
  accountType: text("account_type").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

export const githubRepositories = sqliteTable("github_repositories", {
  id: text("id")
    .primaryKey()
    .$defaultFn(function () {
      return crypto.randomUUID();
    }),
  githubRepositoryId: text("github_repository_id").notNull().unique(),
  installationId: text("installation_id")
    .notNull()
    .references(function () {
      return githubInstallations.id;
    }),
  owner: text("owner").notNull(),
  name: text("name").notNull(),
  fullName: text("full_name").notNull().unique(),
  defaultBranch: text("default_branch").notNull(),
  workingDirectories: text("working_directories", { mode: "json" })
    .$type<string[]>()
    .notNull(),
  webhookId: text("webhook_id"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});
