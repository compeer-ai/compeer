import { expect, test } from "bun:test";
import { createHmac, generateKeyPairSync } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Buffer } from "node:buffer";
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
  return database;
}

type MockHandler = (request: {
  url: string;
  method: string;
  body: unknown;
}) => Response | undefined;

function createFetchMock(handler: MockHandler) {
  const requests: { url: string; method: string; body: unknown }[] = [];
  async function fetchMock(
    input: Parameters<typeof fetch>[0],
    init?: Parameters<typeof fetch>[1],
  ): Promise<Response> {
    const url = String(input);
    const method = init?.method ?? "GET";
    const body =
      typeof init?.body === "string" ? JSON.parse(init.body) : undefined;
    const request = { url, method, body };
    requests.push(request);
    const response = handler(request);
    if (!response) {
      throw new Error(`Unexpected GitHub request: ${method} ${url}`);
    }
    return response;
  }
  return { fetch: fetchMock as unknown as typeof fetch, requests };
}

function withEnvironment<T>(
  values: Record<string, string>,
  run: () => Promise<T>,
): Promise<T> {
  const previous: Record<string, string | undefined> = {};
  for (const key of Object.keys(values)) {
    previous[key] = process.env[key];
    process.env[key] = values[key];
  }
  return run().finally(function () {
    for (const key of Object.keys(values)) {
      if (previous[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = previous[key];
      }
    }
  });
}

test("onboards a repository with working directories, webhook, and workflow PR", async function () {
  const database = createDatabase();
  const privateKey = createPrivateKey();
  const mock = createFetchMock(function (request) {
    const url = new URL(request.url);
    const path = decodeURIComponent(url.pathname);
    if (
      request.method === "POST" &&
      path === "/app/installations/123/access_tokens"
    ) {
      return Response.json({ token: "installation-token" });
    }
    if (request.method === "GET" && path === "/app/installations/123") {
      return Response.json({
        id: 123,
        account: { id: 1, login: "acme", type: "Organization" },
      });
    }
    if (request.method === "GET" && path === "/installation/repositories") {
      return Response.json({
        repositories: [
          {
            id: 42,
            name: "app",
            full_name: "acme/app",
            default_branch: "main",
            owner: { login: "acme" },
          },
        ],
      });
    }
    if (request.method === "POST" && path === "/repos/acme/app/hooks") {
      return Response.json({ id: 99 });
    }
    if (
      request.method === "GET" &&
      path === "/repos/acme/app/git/ref/heads/main"
    ) {
      return Response.json({
        ref: "refs/heads/main",
        object: { sha: "base-sha" },
      });
    }
    if (
      request.method === "GET" &&
      path === "/repos/acme/app/git/ref/heads/compeer/onboarding"
    ) {
      return new Response("Not Found", { status: 404 });
    }
    if (
      request.method === "GET" &&
      path === "/repos/acme/app/git/commits/base-sha"
    ) {
      return Response.json({
        sha: "base-sha",
        tree: { sha: "base-tree" },
      });
    }
    if (request.method === "POST" && path === "/repos/acme/app/git/trees") {
      return Response.json({ sha: "new-tree" });
    }
    if (request.method === "POST" && path === "/repos/acme/app/git/commits") {
      return Response.json({ sha: "new-commit" });
    }
    if (request.method === "POST" && path === "/repos/acme/app/git/refs") {
      return Response.json({ ref: "refs/heads/compeer/onboarding" });
    }
    if (request.method === "GET" && path === "/repos/acme/app/pulls") {
      return Response.json([]);
    }
    if (request.method === "POST" && path === "/repos/acme/app/pulls") {
      return Response.json({
        number: 1,
        html_url: "https://github.com/acme/app/pull/1",
      });
    }
    return undefined;
  });
  const originalFetch = globalThis.fetch;
  globalThis.fetch = mock.fetch;
  try {
    const response = await withEnvironment(
      {
        GITHUB_APP_ID: "123",
        GITHUB_APP_PRIVATE_KEY: privateKey,
        GITHUB_WEBHOOK_SECRET: "webhook-secret",
        GITHUB_APP_SLUG: "compeer-topology",
        TOPOLOGY_PUBLIC_URL: "https://topology.example.com",
      },
      function () {
        return worker.fetch(
          new Request(
            "http://localhost/githubOnboardingExposedService/onboard",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                installationId: 123,
                repositories: [{ owner: "acme", name: "app" }],
                workingDirectories: ["./apps/api/", "packages/core"],
              }),
            },
          ),
          { TOPOLOGY_DB: database },
        );
      },
    );
    expect(response.status).toBe(200);
    const responseBody = (await response.json()) as {
      installationId: string;
      workingDirectories: string[];
      repositories: {
        id: string;
        owner: string;
        name: string;
        webhookId: string;
        pullRequestUrl: string;
      }[];
    };
    expect(responseBody.installationId).toBe("123");
    expect(responseBody.workingDirectories).toEqual([
      "apps/api",
      "packages/core",
    ]);
    expect(responseBody.repositories).toHaveLength(1);
    expect(responseBody.repositories[0]!.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(responseBody.repositories[0]).toMatchObject({
      owner: "acme",
      name: "app",
      webhookId: "99",
      pullRequestUrl: "https://github.com/acme/app/pull/1",
    });
    const hookRequest = mock.requests.find(function (request) {
      return request.url.endsWith("/repos/acme/app/hooks");
    });
    expect(hookRequest?.body).toMatchObject({
      events: ["push"],
      config: {
        url: "https://topology.example.com/githubWebhookExposedService/handle",
        secret: "webhook-secret",
      },
    });
    const treeRequest = mock.requests.find(function (request) {
      return request.url.endsWith("/repos/acme/app/git/trees");
    });
    const treeBody = treeRequest?.body as {
      tree: { path: string; content: string }[];
    };
    const paths = treeBody.tree.map(function (file) {
      return file.path;
    });
    expect(paths).toEqual([
      ".compeer/.gitkeep",
      ".github/workflows/compeer-topology.yml",
    ]);
    const workflow = treeBody.tree[1]!.content;
    expect(workflow).toContain('--working-directory "apps/api"');
    expect(workflow).toContain('--working-directory "packages/core"');
    expect(workflow).not.toContain("package.json");
    const installations = database.sqlite
      .prepare("SELECT * FROM github_installations")
      .all() as {
      id: string;
      github_installation_id: string;
      account_login: string;
    }[];
    expect(installations).toHaveLength(1);
    expect(installations[0]).toMatchObject({
      github_installation_id: "123",
      account_login: "acme",
    });
    const repositories = database.sqlite
      .prepare("SELECT * FROM github_repositories")
      .all() as {
      id: string;
      github_repository_id: string;
      installation_id: string;
      working_directories: string;
      webhook_id: string;
    }[];
    expect(repositories).toHaveLength(1);
    expect(repositories[0]).toMatchObject({
      github_repository_id: "42",
      installation_id: installations[0]!.id,
      webhook_id: "99",
    });
    expect(repositories[0]!.id).toBe(responseBody.repositories[0]!.id);
    expect(JSON.parse(repositories[0]!.working_directories)).toEqual([
      "apps/api",
      "packages/core",
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("comments a cloud link when the webhook topology matches the latest revision", async function () {
  const database = createDatabase();
  database.exec(
    "INSERT INTO github_installations (id, github_installation_id, account_id, account_login, account_type) VALUES ('installation-row-id', '123', '1', 'acme', 'Organization')",
  );
  database.exec(
    "INSERT INTO github_repositories (id, github_repository_id, installation_id, owner, name, full_name, default_branch, working_directories, webhook_id) VALUES ('repository-row-id', '42', 'installation-row-id', 'acme', 'app', 'acme/app', 'main', '[\"apps/api\"]', '99')",
  );
  const privateKey = createPrivateKey();
  const topology = JSON.stringify({
    revision: "source-sha",
    workingDirectories: [
      {
        workingDirectory: "apps/api",
        topology: { exposedServices: {} },
      },
    ],
  });
  const mock = createFetchMock(function (request) {
    const url = new URL(request.url);
    const path = decodeURIComponent(url.pathname);
    if (
      request.method === "POST" &&
      path === "/app/installations/123/access_tokens"
    ) {
      return Response.json({ token: "installation-token" });
    }
    if (
      request.method === "GET" &&
      path === "/repos/acme/app/commits/after-sha/pulls"
    ) {
      return Response.json([
        {
          number: 7,
          state: "open",
          html_url: "https://github.com/acme/app/pull/7",
        },
      ]);
    }
    if (
      request.method === "GET" &&
      path === "/repos/acme/app/contents/.compeer/topology.json"
    ) {
      return Response.json({
        type: "file",
        encoding: "base64",
        content: Buffer.from(topology).toString("base64"),
      });
    }
    if (
      request.method === "POST" &&
      path === "/repos/acme/app/issues/7/comments"
    ) {
      return Response.json({
        id: 1,
        html_url: "https://github.com/acme/app/issues/7#issuecomment-1",
      });
    }
    return undefined;
  });
  const originalFetch = globalThis.fetch;
  globalThis.fetch = mock.fetch;
  try {
    const payload = JSON.stringify({
      before: "source-sha",
      after: "after-sha",
      repository: {
        id: 42,
        name: "app",
        full_name: "acme/app",
        owner: { login: "acme" },
      },
    });
    const signature = `sha256=${createHmac("sha256", "webhook-secret").update(payload).digest("hex")}`;
    const response = await withEnvironment(
      {
        GITHUB_APP_ID: "123",
        GITHUB_APP_PRIVATE_KEY: privateKey,
        GITHUB_WEBHOOK_SECRET: "webhook-secret",
      },
      function () {
        return worker.fetch(
          new Request("http://localhost/githubWebhookExposedService/handle", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Hub-Signature-256": signature,
              "X-GitHub-Event": "push",
            },
            body: payload,
          }),
          { TOPOLOGY_DB: database },
        );
      },
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      handled: true,
      commented: true,
    });
    const commentRequest = mock.requests.find(function (request) {
      return request.url.endsWith("/repos/acme/app/issues/7/comments");
    });
    expect(commentRequest?.body).toEqual({
      body: "The topology of this change can be viewed at https://cloud.compeer.dev/github/acme/app/source-sha.",
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("comments when topology is missing or does not match the latest revision", async function () {
  const database = createDatabase();
  database.exec(
    "INSERT INTO github_installations (id, github_installation_id, account_id, account_login, account_type) VALUES ('installation-row-id', '123', '1', 'acme', 'Organization')",
  );
  database.exec(
    "INSERT INTO github_repositories (id, github_repository_id, installation_id, owner, name, full_name, default_branch, working_directories, webhook_id) VALUES ('repository-row-id', '42', 'installation-row-id', 'acme', 'app', 'acme/app', 'main', '[\"apps/api\"]', '99')",
  );
  const privateKey = createPrivateKey();
  const comments: string[] = [];
  let topologyResponse: () => Response;
  const mock = createFetchMock(function (request) {
    const url = new URL(request.url);
    const path = decodeURIComponent(url.pathname);
    if (
      request.method === "POST" &&
      path === "/app/installations/123/access_tokens"
    ) {
      return Response.json({ token: "installation-token" });
    }
    if (
      request.method === "GET" &&
      path === "/repos/acme/app/commits/after-sha/pulls"
    ) {
      return Response.json([
        {
          number: 7,
          state: "open",
          html_url: "https://github.com/acme/app/pull/7",
        },
      ]);
    }
    if (
      request.method === "GET" &&
      path === "/repos/acme/app/contents/.compeer/topology.json"
    ) {
      return topologyResponse();
    }
    if (
      request.method === "POST" &&
      path === "/repos/acme/app/issues/7/comments"
    ) {
      const body = request.body as { body: string };
      comments.push(body.body);
      return Response.json({
        id: 1,
        html_url: "https://github.com/acme/app/issues/7#issuecomment-1",
      });
    }
    return undefined;
  });
  const originalFetch = globalThis.fetch;
  globalThis.fetch = mock.fetch;
  async function sendWebhook() {
    const payload = JSON.stringify({
      before: "source-sha",
      after: "after-sha",
      repository: {
        id: 42,
        name: "app",
        full_name: "acme/app",
        owner: { login: "acme" },
      },
    });
    const signature = `sha256=${createHmac("sha256", "webhook-secret").update(payload).digest("hex")}`;
    return worker.fetch(
      new Request("http://localhost/githubWebhookExposedService/handle", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Hub-Signature-256": signature,
          "X-GitHub-Event": "push",
        },
        body: payload,
      }),
      { TOPOLOGY_DB: database },
    );
  }
  try {
    await withEnvironment(
      {
        GITHUB_APP_ID: "123",
        GITHUB_APP_PRIVATE_KEY: privateKey,
        GITHUB_WEBHOOK_SECRET: "webhook-secret",
      },
      async function () {
        topologyResponse = function () {
          return new Response("Not Found", { status: 404 });
        };
        expect((await sendWebhook()).status).toBe(200);
        topologyResponse = function () {
          return Response.json({
            type: "file",
            encoding: "base64",
            content: Buffer.from(
              JSON.stringify({
                revision: "old-sha",
                workingDirectories: [
                  {
                    workingDirectory: "apps/api",
                    topology: { exposedServices: {} },
                  },
                ],
              }),
            ).toString("base64"),
          });
        };
        expect((await sendWebhook()).status).toBe(200);
      },
    );
    expect(comments).toEqual([
      "The `.compeer/topology.json` file does not exist in this change.",
      "The topology in this change may not match the latest revision.",
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("rejects webhooks with an invalid signature", async function () {
  const database = createDatabase();
  const originalFetch = globalThis.fetch;
  const mockFetch = async function (): Promise<Response> {
    throw new Error("GitHub should not be called");
  };
  globalThis.fetch = mockFetch as unknown as typeof fetch;
  try {
    const response = await withEnvironment(
      { GITHUB_WEBHOOK_SECRET: "webhook-secret" },
      function () {
        return worker.fetch(
          new Request("http://localhost/githubWebhookExposedService/handle", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Hub-Signature-256": "sha256=invalid",
              "X-GitHub-Event": "push",
            },
            body: "{}",
          }),
          { TOPOLOGY_DB: database },
        );
      },
    );
    expect(response.status).toBe(401);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
