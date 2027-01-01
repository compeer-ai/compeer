import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { FakeD1Database } from "@/test/fakeD1";
import worker from "@/worker";

function createDatabase(): FakeD1Database {
  const database = new FakeD1Database();
  const migration = readFileSync(
    join(import.meta.dir, "../../drizzle/0000_create_github_tables.sql"),
    "utf8",
  );
  for (const statement of migration.split("--> statement-breakpoint")) {
    const trimmed = statement.trim();
    if (trimmed.length > 0) {
      database.exec(trimmed);
    }
  }
  const topologyMigration = readFileSync(
    join(import.meta.dir, "../../drizzle/0001_create_topologies_table.sql"),
    "utf8",
  );
  for (const statement of topologyMigration.split("--> statement-breakpoint")) {
    const trimmed = statement.trim();
    if (trimmed.length > 0) {
      database.exec(trimmed);
    }
  }
  database.exec(
    "INSERT INTO github_installations (id, github_installation_id, account_id, account_login, account_type) VALUES ('installation-row-id', '123', '1', 'acme', 'Organization')",
  );
  database.exec(
    "INSERT INTO github_repositories (id, github_repository_id, installation_id, owner, name, full_name, default_branch, working_directories) VALUES ('repository-row-id', '42', 'installation-row-id', 'acme', 'app', 'acme/app', 'main', '[\"apps/api\"]')",
  );
  return database;
}

test("serves a stored topology from D1 with caching", async function () {
  const topology = {
    revision: "revision-sha",
    workingDirectories: [
      {
        workingDirectory: "apps/api",
        topology: {
          exposedServices: {},
        },
      },
    ],
  };
  const originalCaches = (globalThis as { caches?: unknown }).caches;
  const entries = new Map<string, Response>();
  (globalThis as { caches?: unknown }).caches = {
    default: {
      async match(request: Request) {
        return entries.get(request.url);
      },
      async put(request: Request, response: Response) {
        entries.set(request.url, response);
      },
      async delete(request: Request) {
        return entries.delete(request.url);
      },
    },
  };
  try {
    const database = createDatabase();
    database.exec(
      `INSERT INTO topologies (id, owner, name, revision, topology) VALUES ('topology-row-id', 'acme', 'app', 'revision-sha', '${JSON.stringify(topology).replaceAll("'", "''")}')`,
    );

    async function requestTopology() {
      return worker.fetch(
        new Request(
          "http://localhost/topologyExposedService/githubPullRequestTopology",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              owner: "acme",
              name: "app",
              revision: "revision-sha",
            }),
          },
        ),
        { TOPOLOGY_DB: database },
      );
    }
    const first = await requestTopology();
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual(topology);

    database.exec("DELETE FROM topologies");
    const second = await requestTopology();
    expect(second.status).toBe(200);
    expect(await second.json()).toEqual(topology);
  } finally {
    if (originalCaches === undefined) {
      delete (globalThis as { caches?: unknown }).caches;
    } else {
      (globalThis as { caches?: unknown }).caches = originalCaches;
    }
  }
});
