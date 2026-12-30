import { expect, test } from "bun:test";
import { Buffer } from "node:buffer";
import { createSign, generateKeyPairSync, type KeyObject } from "node:crypto";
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

function createOidcKey(): {
  privateKey: KeyObject;
  jwk: Record<string, string>;
} {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });
  const exported = publicKey.export({ format: "jwk" }) as {
    kty: string;
    n: string;
    e: string;
  };
  return {
    privateKey,
    jwk: {
      kid: "test-key",
      kty: exported.kty,
      n: exported.n,
      e: exported.e,
      alg: "RS256",
      use: "sig",
    },
  };
}

function createOidcToken({
  privateKey,
  repository,
}: {
  privateKey: KeyObject;
  repository: string;
}): string {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(
    JSON.stringify({ alg: "RS256", typ: "JWT", kid: "test-key" }),
  ).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      iss: "https://token.actions.githubusercontent.com",
      aud: "compeer-topology",
      iat: now - 10,
      exp: now + 600,
      repository,
    }),
  ).toString("base64url");
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${payload}`);
  const signature = signer.sign(privateKey).toString("base64url");
  return `${header}.${payload}.${signature}`;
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

test("stores a webhook topology and serves it from D1 with caching", async function () {
  const topology = {
    revision: "revision-sha",
    workingDirectories: [
      {
        workingDirectory: "apps/api",
        topology: {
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
        },
      },
    ],
  };
  const privateKey = createPrivateKey();
  const oidcKey = createOidcKey();
  const oidcToken = createOidcToken({
    privateKey: oidcKey.privateKey,
    repository: "acme/app",
  });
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
    const url = new URL(String(input));
    if (url.hostname === "token.actions.githubusercontent.com") {
      return Response.json({ keys: [oidcKey.jwk] });
    }
    if (
      url.pathname === "/app/installations/123/access_tokens" &&
      url.search === ""
    ) {
      return Response.json({ token: "installation-token" });
    }
    if (
      url.pathname === "/repos/acme/app/issues/7/comments" &&
      url.search === ""
    ) {
      return Response.json({
        id: 1,
        html_url: "https://github.com/acme/app/issues/7#issuecomment-1",
      });
    }
    throw new Error(`Unexpected request: ${String(input)}`);
  } as unknown as typeof fetch;
  const previousAppId = process.env.GITHUB_APP_ID;
  const previousPrivateKey = process.env.GITHUB_APP_PRIVATE_KEY;
  process.env.GITHUB_APP_ID = "123";
  process.env.GITHUB_APP_PRIVATE_KEY = privateKey;
  try {
    const database = createDatabase();
    const webhookResponse = await worker.fetch(
      new Request("http://localhost/githubWebhookExposedService/handle", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${oidcToken}`,
        },
        body: JSON.stringify({
          repository: { owner: "acme", name: "app" },
          pullRequestNumber: 7,
          headSha: "revision-sha",
          topology,
        }),
      }),
      { TOPOLOGY_DB: database },
    );
    expect(webhookResponse.status).toBe(200);
    const stored = database.sqlite
      .prepare("SELECT * FROM topologies WHERE revision = ?")
      .all("revision-sha");
    expect(stored).toHaveLength(1);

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
