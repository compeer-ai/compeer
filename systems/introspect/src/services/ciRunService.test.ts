import { beforeEach, describe, expect, test } from "bun:test";
import { createCiRunRepository } from "../repositories/ciRunRepository";
import { createDatabase } from "../utilities/database";
import { createCiRunService } from "./ciRunService";

describe("ciRunService", function () {
  let service: ReturnType<typeof createCiRunService>;

  beforeEach(async function () {
    const db = createDatabase(":memory:");
    await db.$client.execute(`create table ci_runs (
      id text primary key not null,
      url text not null,
      source_system text not null,
      timestamp integer not null default (unixepoch() * 1000)
    )`);
    service = createCiRunService(createCiRunRepository(db));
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
    expect(missing).toBeUndefined();
  });

  test("validates creation, pagination, and ids", async function () {
    const [, createError] = await service.create({
      url: "",
      sourceSystem: "GITHUB",
    });
    expect(createError).not.toBeNull();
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
});
