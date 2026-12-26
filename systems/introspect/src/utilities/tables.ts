import { sql } from "drizzle-orm";
import { check, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const multitenancy = sqliteTable("multitenancy", {
  id: text("id")
    .primaryKey()
    .$defaultFn(function () {
      return crypto.randomUUID();
    }),
  name: text("name").notNull(),
});

export const instances = sqliteTable("instances", {
  id: text("id")
    .primaryKey()
    .$defaultFn(function () {
      return crypto.randomUUID();
    }),
  name: text("name").notNull(),
});

export const introspections = sqliteTable(
  "introspections",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(function () {
        return crypto.randomUUID();
      }),
    version: integer("version").$type<1>().notNull(),
    value: text("value", { mode: "json" }).$type<unknown>().notNull(),
    timestamp: integer("timestamp", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  function (table) {
    return [
      check("introspections_version_check", sql`${table.version} = 1`),
      check("introspections_value_json_check", sql`json_valid(${table.value})`),
    ];
  },
);

export const ciRuns = sqliteTable(
  "ci_runs",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(function () {
        return crypto.randomUUID();
      }),
    url: text("url").notNull(),
    sourceSystem: text("source_system", {
      enum: ["GITHUB", "GITLAB", "BITBUCKET"],
    }).notNull(),
    timestamp: integer("timestamp", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  function (table) {
    return [
      check(
        "ci_runs_source_system_check",
        sql`${table.sourceSystem} in ('GITHUB', 'GITLAB', 'BITBUCKET')`,
      ),
    ];
  },
);
