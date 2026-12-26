import { afterEach, describe, expect, test } from "bun:test";
import { createClient } from "@libsql/client";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { server } from "./server";

const originalDatabaseUrl = process.env.TURSO_DATABASE_URL;
const originalToken = process.env.TURSO_AUTH_TOKEN;
let directory: string | undefined;

afterEach(async function () {
  if (originalDatabaseUrl === undefined) {
    delete process.env.TURSO_DATABASE_URL;
  } else {
    process.env.TURSO_DATABASE_URL = originalDatabaseUrl;
  }
  if (originalToken === undefined) {
    delete process.env.TURSO_AUTH_TOKEN;
  } else {
    process.env.TURSO_AUTH_TOKEN = originalToken;
  }
  if (directory) {
    await rm(directory, { recursive: true, force: true });
    directory = undefined;
  }
});

async function post(layer: string, body: object) {
  return server.fetch(
    new Request(`http://localhost/multitenancyExposedService/${layer}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

describe("tenant onboarding", function () {
  test("registers exposed services under their exposed names", async function () {
    const response = await server.fetch(
      new Request("http://localhost/openapi.json"),
    );
    const document = (await response.json()) as {
      paths: Record<string, unknown>;
    };
    expect(document.paths["/ciRunExposedService/create"]).toBeDefined();
    expect(document.paths["/instanceExposedService/create"]).toBeDefined();
    expect(document.paths["/introspectionExposedService/create"]).toBeDefined();
    expect(document.paths["/multitenancyExposedService/onboard"]).toBeDefined();
  });

  test("stores and deletes tenant configuration in the internal database", async function () {
    directory = await mkdtemp(join(tmpdir(), "introspect-tenants-"));
    process.env.TURSO_DATABASE_URL = `file:${directory}/{tenantId}.db`;
    process.env.TURSO_AUTH_TOKEN = "";
    const internal = createClient({
      url: `file:${join(directory, "internal.db")}`,
    });
    await internal.execute(
      "CREATE TABLE multitenancy (id text PRIMARY KEY NOT NULL, name text NOT NULL)",
    );
    const response = await post("onboard", { name: "Example" });
    expect(response.status).toBe(200);
    const tenant = (await response.json()) as { id: string; name: string };
    expect(tenant.name).toBe("Example");
    const rows = await internal.execute({
      sql: "SELECT id, name FROM multitenancy WHERE id = ?",
      args: [tenant.id],
    });
    expect(rows.rows[0]).toMatchObject(tenant);
    expect(await readdir(directory)).toEqual(["internal.db"]);
    expect((await post("offboard", { id: tenant.id })).status).toBe(200);
    expect(
      (await internal.execute("SELECT * FROM multitenancy")).rows,
    ).toHaveLength(0);
    expect(await readdir(directory)).toEqual(["internal.db"]);
    internal.close();
    expect((await post("offboard", { id: tenant.id })).status).toBe(404);
  });

  test("rejects invalid names and IDs", async function () {
    expect((await post("onboard", { name: "   " })).status).toBe(400);
    expect((await post("offboard", { id: "../outside" })).status).toBe(400);
  });
});
