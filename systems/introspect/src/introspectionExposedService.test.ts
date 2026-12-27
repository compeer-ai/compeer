import { describe, expect, test } from "bun:test";
import { createIntrospectServer } from "@/server";
import worker from "@/worker";

describe("introspection creation", function () {
  test("stores the framework topology under the returned UUID", async function () {
    const stored = new Map<string, string>();
    const storage = {
      async put(key: string, value: string) {
        stored.set(key, value);
      },
    };
    const server = createIntrospectServer(storage);
    const topologyResponse = await server.fetch(new Request("http://localhost/topology"));
    const topology = await topologyResponse.json();
    const response = await worker.fetch(new Request("http://localhost/introspectionExposedService/create", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(topology),
    }), { INTROSPECTIONS: storage });

    expect(response.status).toBe(200);
    const body = await response.json() as { id: string };
    expect(body.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(JSON.parse(stored.get(body.id)!)).toEqual(topology);
    expect((await server.fetch(new Request("http://localhost/introspectionExposedService/readAll", { method: "POST", body: "{}" }))).status).toBe(404);
  });

  test("rejects invalid topology and reports storage failures", async function () {
    const server = createIntrospectServer({
      async put() {
        throw new Error("storage unavailable");
      },
    });
    async function submit(body: unknown) {
      return server.fetch(new Request("http://localhost/introspectionExposedService/create", {
        method: "POST",
        body: JSON.stringify(body),
      }));
    }
    expect((await submit({ exposedServices: { service: {} } })).status).toBe(400);
    expect((await submit({ exposedServices: {} })).status).toBe(500);
    const missing = createIntrospectServer();
    expect((await missing.fetch(new Request("http://localhost/introspectionExposedService/create", {
      method: "POST",
      body: JSON.stringify({ exposedServices: {} }),
    }))).status).toBe(500);
  });
});
