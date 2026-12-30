import { sql } from "drizzle-orm";
import * as v from "valibot";
import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { pullRequestTopologySchema } from "@/schemas/pullRequestTopologySchema";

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
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

export const topologies = sqliteTable(
  "topologies",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(function () {
        return crypto.randomUUID();
      }),
    owner: text("owner").notNull(),
    name: text("name").notNull(),
    revision: text("revision").notNull(),
    topology: text("topology", { mode: "json" })
      .$type<v.InferOutput<typeof pullRequestTopologySchema>>()
      .notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  function (table) {
    return [
      uniqueIndex("topologies_owner_name_revision_unique").on(
        table.owner,
        table.name,
        table.revision,
      ),
    ];
  },
);
