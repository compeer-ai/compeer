import { expect, test } from "bun:test";
import { Buffer } from "node:buffer";
import { generateKeyPairSync } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { FakeD1Database } from "@/test/fakeD1";
import worker from "@/worker";

function createPrivateKey(): string {
  const { privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });
  return privateKey.export({ type: "pkcs8", format: "pem" }).toString();
}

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
  database.exec(
    "INSERT INTO github_installations (id, github_installation_id, account_id, account_login, account_type) VALUES ('installation-row-id', '123', '1', 'acme', 'Organization')",
  );
  database.exec(
    "INSERT INTO github_repositories (id, github_repository_id, installation_id, owner, name, full_name, default_branch, working_directories) VALUES ('repository-row-id', '42', 'installation-row-id', 'acme', 'app', 'acme/app', 'main', '[\"apps/api\"]')",
  );
  return database;
}

test("reads, validates, and caches a pull request topology", async function () {
  const topology = {
    exposedServices: {
      greetService: {
        utilities: {},
        repositories: {},
        layers: {
          greet: {
            input: { type: "object" },
            output: { type: "object" },
          },
        },
      },
    },
  };
  const privateKey = createPrivateKey();
  const requests: string[] = [];
  const originalFetch = globalThis.fetch;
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
  globalThis.fetch = async function (
    input: Parameters<typeof fetch>[0],
  ): Promise<Response> {
    const url = String(input);
    requests.push(url);
    const parsed = new URL(url);
    if (
      parsed.pathname === "/app/installations/123/access_tokens" &&
      parsed.search === ""
    ) {
      return Response.json({ token: "installation-token" });
    }
    if (
      decodeURIComponent(parsed.pathname) ===
        "/repos/acme/app/contents/.compeer/topology.json" &&
      parsed.searchParams.get("ref") === "revision-sha"
    ) {
      return Response.json({
        type: "file",
        encoding: "base64",
        content: Buffer.from(JSON.stringify(topology)).toString("base64"),
      });
    }
    throw new Error(`Unexpected request: ${url}`);
  } as unknown as typeof fetch;
  const previousAppId = process.env.GITHUB_APP_ID;
  const previousPrivateKey = process.env.GITHUB_APP_PRIVATE_KEY;
  process.env.GITHUB_APP_ID = "123";
  process.env.GITHUB_APP_PRIVATE_KEY = privateKey;
  try {
    const database = createDatabase();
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
    const requestCount = requests.length;
    const second = await requestTopology();
    expect(second.status).toBe(200);
    expect(await second.json()).toEqual(topology);
    expect(requests.length).toBe(requestCount);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalCaches === undefined) {
      delete (globalThis as { caches?: unknown }).caches;
    } else {
      (globalThis as { caches?: unknown }).caches = originalCaches;
    }
    if (previousAppId === undefined) {
      delete process.env.GITHUB_APP_ID;
    } else {
      process.env.GITHUB_APP_ID = previousAppId;
    }
    if (previousPrivateKey === undefined) {
      delete process.env.GITHUB_APP_PRIVATE_KEY;
    } else {
      process.env.GITHUB_APP_PRIVATE_KEY = previousPrivateKey;
    }
  }
});
