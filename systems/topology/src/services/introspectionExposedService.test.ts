import { expect, test } from "bun:test";
import worker from "@/worker";

test("stores a framework topology in the Worker's KV binding", async function () {
  const values = new Map<string, string>();
  const storage = {
    async put(key: string, value: string) {
      values.set(key, value);
    },
  };
  const topology = await (
    await worker.fetch(new Request("http://localhost/topology"))
  ).json();
  const response = await worker.fetch(
    new Request("http://localhost/introspectionExposedService/create", {
      method: "POST",
      body: JSON.stringify(topology),
    }),
    { INTROSPECTIONS: storage },
  );
  expect(response.status).toBe(200);
  const { id } = (await response.json()) as { id: string };
  expect(id).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
  expect(JSON.parse(values.get(id)!)).toEqual(topology);
});

test("rejects invalid input and handles unavailable storage", async function () {
  const storage = {
    async put() {
      throw new Error("unavailable");
    },
  };
  async function submit(body: unknown) {
    return worker.fetch(
      new Request("http://localhost/introspectionExposedService/create", {
        method: "POST",
        body: JSON.stringify(body),
      }),
      { INTROSPECTIONS: storage },
    );
  }
  expect((await submit({ exposedServices: { invalid: {} } })).status).toBe(400);
  expect((await submit({ exposedServices: {} })).status).toBe(500);
  const missing = await worker.fetch(
    new Request("http://localhost/introspectionExposedService/create", {
      method: "POST",
      body: JSON.stringify({ exposedServices: {} }),
    }),
  );
  expect(missing.status).toBe(500);
  expect(await missing.json()).toEqual({
    error: "Introspection storage is not configured",
  });
});
