import { describe, expect, test } from "bun:test";
import { server } from "@/server";
import { environmentVariablesService } from "@/services/environmentVariablesService";

describe("introspect server", function () {
  test("exposes framework endpoints without application services", async function () {
    const alive = await server.fetch(new Request("http://localhost/_alive"));
    expect(alive.status).toBe(200);

    const topology = await server.fetch(new Request("http://localhost/topology"));
    expect(await topology.json()).toEqual({ exposedServices: {} });

    const removed = await server.fetch(
      new Request("http://localhost/introspectionExposedService/create", {
        method: "POST",
        body: "{}",
      }),
    );
    expect(removed.status).toBe(404);
  });

  test("retains the environment variable service", async function () {
    const key = "COMPEER_INTROSPECT_TEST_ENV";
    const previous = process.env[key];
    try {
      process.env[key] = "configured";
      expect(await environmentVariablesService.retrieve({ key })).toEqual([
        "configured",
        null,
      ]);
      delete process.env[key];
      const [, error] = await environmentVariablesService.retrieve({ key });
      expect(error).not.toBeNull();
    } finally {
      if (previous === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = previous;
      }
    }
  });
});
