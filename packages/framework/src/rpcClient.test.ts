import { expect, test } from "bun:test";
import * as v from "valibot";
import { createExposedService } from "./exposedService";
import { createRpcClient } from "./rpcClient";
import { createServer } from "./server";

const service = createExposedService()(function ({ layer, result }) {
  return {
    greet: layer({
      input: v.object({ name: v.string() }),
      output: v.object({ message: v.string() }),
    })(async function ({ name }) {
      return result.ok({ message: `Hello ${name}` });
    }),
    fail: layer({ input: v.object({}), output: v.object({}) })(
      async function () {
        return result.conflict({ reason: "conflict" });
      },
    ),
  };
});

type Services = { "my service": typeof service };

test("calls framework layers and preserves server errors", async function () {
  const server = createServer({ "my service": service });
  const client = createRpcClient<Services>({
    baseUrl: "https://example.test",
    fetch: function (input, init) {
      return server.fetch(new Request(input.toString(), init));
    },
  });
  const [value, error] = await client["my service"].greet({ name: "Ada" });
  expect(error).toBeNull();
  expect(value).toEqual({ message: "Hello Ada" });
  const [, failure] = await client["my service"].fail({});
  expect(failure).toEqual({ status: 409, error: { reason: "conflict" } });

  if (false) {
    // @ts-expect-error The layer requires a string name.
    await client["my service"].greet({ name: 123 });
    // @ts-expect-error Unknown layers are not callable.
    await client["my service"].missing({});
    if (value !== null) {
      const message: string = value!.message;
      // @ts-expect-error The output schema does not contain an id.
      value!.id;
      void message;
    }
  }
});

test("uses the base path, request options, and reports transport failures", async function () {
  const controller = new AbortController();
  const client = createRpcClient<Services>({
    baseUrl: "https://example.test/api",
    headers: { authorization: "default" },
    fetch: async function (input, init) {
      expect(String(input)).toBe("https://example.test/api/my%20service/greet");
      expect(new Headers(init?.headers).get("authorization")).toBe("override");
      expect(init?.signal).toBe(controller.signal);
      throw new Error("offline");
    },
  });
  const [, error] = await client["my service"].greet(
    { name: "Ada" },
    { headers: { authorization: "override" }, signal: controller.signal },
  );
  expect(error?.status).toBeNull();
  expect(error?.error).toBeInstanceOf(Error);
});
