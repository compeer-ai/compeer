import { expect, test } from "bun:test";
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
      throw new Error(`Unexpected request: ${method} ${url}`);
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

test("onboards a repository and registers a deployment status webhook", async function () {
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
    return undefined;
  });
  const originalFetch = globalThis.fetch;
  globalThis.fetch = mock.fetch;
  try {
    const response = await withEnvironment(
      {
        GITHUB_APP_ID: "123",
        GITHUB_APP_PRIVATE_KEY: privateKey,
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
    if (response.status !== 200) { console.log("ONBOARD ERROR", await response.clone().text()); }
    expect(response.status).toBe(200);
    const responseBody = (await response.json()) as {
      installationId: string;
      workingDirectories: string[];
      repositories: {
        id: string;
        owner: string;
        name: string;
        webhookUrl: string;
      }[];
    };
    expect(responseBody.installationId).toBe("123");
    expect(responseBody.workingDirectories).toEqual([
      "apps/api",
      "packages/core",
    ]);
    expect(responseBody.repositories).toHaveLength(1);
    expect(responseBody.repositories[0]).toMatchObject({
      owner: "acme",
      name: "app",
      webhookUrl:
        "https://topology.example.com/githubWebhookExposedService/handleDeploymentStatus",
    });
    const hookRequest = mock.requests.find(function (request) {
      return request.url.endsWith("/repos/acme/app/hooks");
    });
    expect(hookRequest?.body).toEqual({
      name: "web",
      active: true,
      events: ["deployment_status"],
      config: {
        url: "https://topology.example.com/githubWebhookExposedService/handleDeploymentStatus",
        content_type: "json",
      },
    });
    const hooksRequests = mock.requests.filter(function (request) {
      return request.url.endsWith("/hooks");
    });
    expect(hooksRequests).toHaveLength(1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("adds a topology log url when the deployed environment exposes a valid topology", async function () {
  const database = createDatabase();
  database.exec(
    "INSERT INTO github_installations (id, github_installation_id, account_id, account_login, account_type) VALUES ('installation-row-id', '123', '1', 'acme', 'Organization')",
  );
  database.exec(
    "INSERT INTO github_repositories (id, github_repository_id, installation_id, owner, name, full_name, default_branch, working_directories) VALUES ('repository-row-id', '42', 'installation-row-id', 'acme', 'app', 'acme/app', 'main', '[]')",
  );
  const privateKey = createPrivateKey();
  const mock = createFetchMock(function (request) {
    const url = new URL(request.url);
    if (url.hostname === "app.example.com" && url.pathname === "/_topology") {
      return Response.json(topology);
    }
    const path = decodeURIComponent(url.pathname);
    if (
      request.method === "POST" &&
      path === "/app/installations/123/access_tokens"
    ) {
      return Response.json({ token: "installation-token" });
    }
    if (
      request.method === "POST" &&
      path === "/repos/acme/app/deployments/555/statuses"
    ) {
      return Response.json({ id: 1 });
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
      },
      function () {
        return worker.fetch(
          new Request("http://localhost/githubWebhookExposedService/handleDeploymentStatus", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "created",
              deployment: {
                id: 555,
                environment: "production",
              },
              deployment_status: {
                state: "success",
                environment: "production",
                environment_url: "https://app.example.com",
              },
              repository: {
                name: "app",
                full_name: "acme/app",
                owner: { login: "acme" },
              },
            }),
          }),
          { TOPOLOGY_DB: database },
        );
      },
    );
    if (response.status !== 200) { console.log("WEBHOOK ERROR", await response.clone().text()); }
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      handled: true,
      logged: true,
    });
    const statusRequest = mock.requests.find(function (request) {
      return request.url.endsWith("/repos/acme/app/deployments/555/statuses");
    });
    expect(statusRequest?.body).toEqual({
      state: "success",
      log_url: "https://cloud.compeer.dev/topology/acme/app/production",
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("does not log when the deployment does not expose a valid topology", async function () {
  const database = createDatabase();
  database.exec(
    "INSERT INTO github_installations (id, github_installation_id, account_id, account_login, account_type) VALUES ('installation-row-id', '123', '1', 'acme', 'Organization')",
  );
  database.exec(
    "INSERT INTO github_repositories (id, github_repository_id, installation_id, owner, name, full_name, default_branch, working_directories) VALUES ('repository-row-id', '42', 'installation-row-id', 'acme', 'app', 'acme/app', 'main', '[]')",
  );
  const mock = createFetchMock(function (request) {
    const url = new URL(request.url);
    if (url.hostname === "app.example.com" && url.pathname === "/_topology") {
      return Response.json({ not: "a topology" });
    }
    return undefined;
  });
  const originalFetch = globalThis.fetch;
  globalThis.fetch = mock.fetch;
  try {
    const response = await worker.fetch(
      new Request("http://localhost/githubWebhookExposedService/handleDeploymentStatus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deployment: { id: 555, environment: "production" },
          deployment_status: {
            state: "success",
            environment: "production",
            environment_url: "https://app.example.com",
          },
          repository: {
            name: "app",
            full_name: "acme/app",
            owner: { login: "acme" },
          },
        }),
      }),
      { TOPOLOGY_DB: database },
    );
    if (response.status !== 200) { console.log("WEBHOOK2 ERROR", await response.clone().text()); }
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      handled: true,
      logged: false,
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
