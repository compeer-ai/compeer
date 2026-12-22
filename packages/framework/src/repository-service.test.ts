import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import * as v from "valibot";
import { createRepository } from "./repository";
import { createService } from "./service";

const items = sqliteTable("items", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  note: text("note"),
});

describe("repository schemas and service injection", function () {
  test("generates insert, select, and update schemas from the table", function () {
    const client = new Database(":memory:");
    try {
      const repository = createRepository({
        db: drizzle(client),
        table: items,
      })(function () {
        return {};
      });
      expect(
        v.safeParse(repository.insertSchema, { name: "item" }).success,
      ).toBe(true);
      expect(v.safeParse(repository.insertSchema, {}).success).toBe(false);
      expect(
        v.safeParse(repository.selectSchema, {
          id: 1,
          name: "item",
          note: null,
        }).success,
      ).toBe(true);
      expect(
        v.safeParse(repository.selectSchema, { name: "item" }).success,
      ).toBe(false);
      expect(v.safeParse(repository.updateSchema, { note: null }).success).toBe(
        true,
      );
      expect(v.safeParse(repository.updateSchema, { name: 1 }).success).toBe(
        false,
      );
    } finally {
      client.close();
    }
  });

  test("provides repositories and utilities to layers", async function () {
    const repository = { name: "injected" };
    async function utility() {
      return ["utility", null] as [string, null];
    }
    const service = createService({
      repositories: { repository },
      utilities: { utility },
    })(function ({ layer, result }) {
      return {
        read: layer(v.object({}))(async function ({ repositories, utilities }) {
          const [value] = await utilities.utility();
          return result.ok([repositories.repository.name, value]);
        }),
      };
    });
    expect(await service.read({})).toEqual([["injected", "utility"], null]);
  });
});
