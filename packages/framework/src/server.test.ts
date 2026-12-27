import { expect, test } from "bun:test";
import { createServer } from "./server";

test("GET /_alive returns an empty 200 response", async function () {
  const server = createServer({});
  const response = await server.fetch(new Request("http://localhost/_alive"));

  expect(response.status).toBe(200);
  expect(await response.text()).toBe("");
});

test("/_alive rejects unsupported methods", async function () {
  const server = createServer({});
  const response = await server.fetch(
    new Request("http://localhost/_alive", { method: "POST" }),
  );

  expect(response.status).toBe(405);
  expect(response.headers.get("Allow")).toBe("GET");
});
