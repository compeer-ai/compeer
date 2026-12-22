import { beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { createServer } from "@compeer-ai/framework";
import type { introspectionService } from "@/services/introspectionService";
import type { db as database } from "@/utilities/database";

describe("introspectionService", function () {
  let service: typeof introspectionService;
  let db: typeof database;

  beforeAll(async function () {
    const previousUrl = process.env.TURSO_DATABASE_URL;
    const previousToken = process.env.TURSO_AUTH_TOKEN;
    process.env.TURSO_DATABASE_URL = ":memory:";
    delete process.env.TURSO_AUTH_TOKEN;
    try {
      db = (await import("@/utilities/database")).db;
      service = (await import("@/services/introspectionService"))
        .introspectionService;
    } finally {
      if (previousUrl === undefined) {
        delete process.env.TURSO_DATABASE_URL;
      } else {
        process.env.TURSO_DATABASE_URL = previousUrl;
      }
      if (previousToken === undefined) {
        delete process.env.TURSO_AUTH_TOKEN;
      } else {
        process.env.TURSO_AUTH_TOKEN = previousToken;
      }
    }
    await db.$client.execute(`create table introspections (
      id text primary key not null,
      version integer not null check (version = 1),
      value text not null check (json_valid(value)),
      timestamp integer not null default (unixepoch() * 1000)
    )`);
  });

  beforeEach(async function () {
    await db.$client.execute("delete from introspections");
  });

  test("creates, reads, and paginates introspections in stable order", async function () {
    for (const id of ["c", "a", "b"]) {
      const [, error] = await service.create({
        id,
        version: 1,
        value: { id, nested: [true, null, 3] },
        timestamp: new Date(1000),
      });
      expect(error).toBeNull();
    }
    const [page, pageError] = await service.readAll({
      limit: "1",
      offset: "1",
    });
    expect(pageError).toBeNull();
    expect(
      page?.map(function (record) {
        return record.id;
      }),
    ).toEqual(["b"]);

    const [record, readError] = await service.readById({ id: "c" });
    expect(readError).toBeNull();
    expect(record).toEqual({
      id: "c",
      version: 1,
      value: { id: "c", nested: [true, null, 3] },
      timestamp: new Date(1000),
    });
    const [missing, missingError] = await service.readById({ id: "missing" });
    expect(missingError).toBeNull();
    expect(missing).toBeNull();

    const [, defaultError] = await service.create({
      version: 1,
      value: { default: true },
    });
    expect(defaultError).toBeNull();
    const [all] = await service.readAll({ limit: "10", offset: "0" });
    expect(all).toHaveLength(4);
    expect(
      all?.find(function (item) {
        return (item.value as { default?: boolean }).default === true;
      })?.id,
    ).toBeTruthy();
  });

  test("rejects invalid creation, pagination, and IDs", async function () {
    for (const input of [
      { version: 2, value: {} },
      { version: 1, value: undefined },
      { version: 1, value: null },
      { version: 1, value: { invalid: Infinity } },
    ]) {
      const [, error] = await service.create(
        input as Parameters<typeof service.create>[0],
      );
      expect(error).not.toBeNull();
    }
    for (const input of [
      { limit: "0", offset: "0" },
      { limit: "1", offset: "-1" },
      { limit: "1.5", offset: "0" },
      { limit: "", offset: "0" },
      { limit: "9007199254740992", offset: "0" },
    ]) {
      const [, error] = await service.readAll(input);
      expect(error).not.toBeNull();
    }
    const [, error] = await service.readById({ id: "" });
    expect(error).not.toBeNull();
  });

  test("exposes JSON creation and lookup over fetch", async function () {
    const server = createServer({ introspectionService: service });
    const created = await server.fetch(
      new Request("http://localhost/introspectionService/create", {
        method: "POST",
        body: JSON.stringify({
          id: "http-record",
          version: 1,
          value: { nested: [true, null] },
          timestamp: "2020-01-01T00:00:00.000Z",
        }),
      }),
    );
    expect(created.status).toBe(200);
    const response = await server.fetch(
      new Request("http://localhost/introspectionService/readById", {
        method: "POST",
        body: JSON.stringify({ id: "http-record" }),
      }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      id: "http-record",
      version: 1,
      value: { nested: [true, null] },
      timestamp: "2020-01-01T00:00:00.000Z",
    });
    const missing = await server.fetch(
      new Request("http://localhost/introspectionService/readById", {
        method: "POST",
        body: JSON.stringify({ id: "missing" }),
      }),
    );
    expect(await missing.json()).toBeNull();
  });
});
