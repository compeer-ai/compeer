import { beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { createServer } from "@compeer-ai/framework";
import type { ciRunService } from "@/services/ciRunService";
import type { db as database } from "@/utilities/database";

describe("ciRunService", function () {
  let service: typeof ciRunService;
  let db: typeof database;

  beforeAll(async function () {
    const previousUrl = process.env.TURSO_DATABASE_URL;
    const previousToken = process.env.TURSO_AUTH_TOKEN;
    process.env.TURSO_DATABASE_URL = ":memory:";
    delete process.env.TURSO_AUTH_TOKEN;
    try {
      db = (await import("@/utilities/database")).db;
      service = (await import("@/services/ciRunService")).ciRunService;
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
    await db.$client.execute(`create table ci_runs (
      id text primary key not null,
      url text not null,
      source_system text not null,
      timestamp integer not null default (unixepoch() * 1000)
    )`);
  });

  beforeEach(async function () {
    await db.$client.execute("delete from ci_runs");
  });

  test("creates runs, retrieves them by id, and paginates in a stable order", async function () {
    for (const id of ["c", "a", "b"]) {
      const [, error] = await service.create({
        id,
        url: `https://example.com/${id}`,
        sourceSystem: "GITHUB",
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
      page?.map(function (run) {
        return run.id;
      }),
    ).toEqual(["b"]);

    const [run, readError] = await service.readById({ id: "c" });
    expect(readError).toBeNull();
    expect(run).toMatchObject({
      id: "c",
      url: "https://example.com/c",
      sourceSystem: "GITHUB",
      timestamp: new Date(1000),
    });
    const [missing, missingError] = await service.readById({ id: "missing" });
    expect(missingError).toBeNull();
    expect(missing).toBeNull();
  });

  test("validates creation, pagination, and ids", async function () {
    const [, createError] = await service.create({
      url: "",
      sourceSystem: "GITHUB",
    });
    expect(createError).not.toBeNull();
    const [, timestampError] = await service.create({
      url: "https://example.com/run",
      sourceSystem: "GITHUB",
      timestamp: "not a date",
    });
    expect(timestampError).not.toBeNull();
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
    const [, idError] = await service.readById({ id: "" });
    expect(idError).not.toBeNull();
  });

  test("exposes creation and lookup over fetch", async function () {
    const server = createServer({ ciRunService: service });
    const created = await server.fetch(
      new Request("http://localhost/ciRunService/create", {
        method: "POST",
        body: JSON.stringify({
          id: "http-run",
          url: "https://example.com/run",
          sourceSystem: "GITHUB",
          timestamp: "2020-01-01T00:00:00.000Z",
        }),
      }),
    );
    expect(created.status).toBe(200);
    const response = await server.fetch(
      new Request("http://localhost/ciRunService/readById", {
        method: "POST",
        body: JSON.stringify({ id: "http-run" }),
      }),
    );
    expect(await response.json()).toEqual({
      id: "http-run",
      url: "https://example.com/run",
      sourceSystem: "GITHUB",
      timestamp: "2020-01-01T00:00:00.000Z",
    });
  });
});
