import { afterEach, describe, expect, mock, spyOn, test } from "bun:test";
import * as v from "valibot";
import { createClient } from "./client";
import { RequestMimeType } from "../index";
import { createExposedService } from "./exposedService";
import { createServer } from "./server";

afterEach(function () {
  mock.restore();
});

const input = v.object({ name: v.pipe(v.string(), v.trim()) });
const output = v.object({ greeting: v.string() });

function asFetch(
  handler: (
    url: string | URL | Request,
    options?: RequestInit,
  ) => Promise<Response>,
): typeof fetch {
  return Object.assign(handler, {
    preconnect: globalThis.fetch.preconnect,
  }) as typeof fetch;
}

function makeClient() {
  return createClient({ baseUrl: new URL("https://example.com/api") })(
    function ({ request }) {
      return {
        greet: request.post(
          "/greetService/greet",
          RequestMimeType.JSON,
        )({ input, output }),
        search: request.get(
          "/search?existing=yes",
          "application/json",
        )({
          input: v.object({
            name: v.pipe(v.string(), v.trim()),
            tags: v.array(v.string()),
            page: v.number(),
            optional: v.optional(v.string()),
          }),
          output,
        }),
        text: request.get(
          "/text",
          RequestMimeType.TEXT,
        )({ input: v.object({}) }),
        check: request.head(
          "/check",
          "application/json",
        )({ output: v.undefined() }),
      };
    },
  );
}

function verifyClientTypes() {
  const client = makeClient();
  // @ts-expect-error GET input is required.
  client.search();
  // @ts-expect-error GET input must match its schema.
  client.search({ name: 1, tags: [], page: 1 });
  createClient({ baseUrl: new URL("https://example.com") })(function ({
    request,
  }) {
    // @ts-expect-error Text responses do not accept an output schema.
    request.get("/", "text/plain")({ input, output });
    // @ts-expect-error JSON responses require an output schema.
    request.post("/", "application/json")({ input });
    return {};
  });
}

describe("createClient", function () {
  test("GET validates and encodes query parameters without a body", async function () {
    spyOn(globalThis, "fetch").mockImplementation(
      asFetch(async function (url, options) {
        expect(String(url)).toBe(
          "https://example.com/api/search?existing=yes&name=Ada+Lovelace&tags=one&tags=two&page=2",
        );
        expect(options?.method).toBe("GET");
        expect(options?.body).toBeUndefined();
        expect(new Headers(options?.headers).get("Accept")).toBe(
          "application/json",
        );
        return Response.json({ greeting: "Hello" });
      }),
    );
    expect(
      await makeClient().search({
        name: " Ada Lovelace ",
        tags: ["one", "two"],
        page: 2,
      }),
    ).toEqual([{ greeting: "Hello" }, null]);
  });

  test("rejects non-object and nested GET parameters before fetching", async function () {
    const fetch = spyOn(globalThis, "fetch");
    const client = createClient({ baseUrl: new URL("https://example.com") })(
      function ({ request }) {
        return {
          nested: request.get(
            "/",
            "application/json",
          )({
            input: v.object({ nested: v.object({ x: v.string() }) }),
            output,
          }),
        };
      },
    );
    const [, error] = await client.nested({ nested: { x: "a" } });
    expect(error?.error).toBeInstanceOf(TypeError);
    expect(fetch).not.toHaveBeenCalled();
  });

  test("returns text directly without an output schema", async function () {
    spyOn(globalThis, "fetch").mockImplementation(
      asFetch(async function (_url, options) {
        expect(new Headers(options?.headers).get("Accept")).toBe("text/plain");
        return new Response("version 1");
      }),
    );
    expect(await makeClient().text({})).toEqual(["version 1", null]);
  });

  test("sends transformed JSON with per-call headers and signal", async function () {
    const controller = new AbortController();
    spyOn(globalThis, "fetch").mockImplementation(
      asFetch(async function (url, options) {
        expect(String(url)).toBe("https://example.com/api/greetService/greet");
        expect(options?.method).toBe("POST");
        expect(options?.body).toBe('{"name":"Ada"}');
        const headers = new Headers(options?.headers);
        expect(headers.get("authorization")).toBe("Bearer token");
        expect(headers.get("content-type")).toBe("application/json");
        expect(headers.get("accept")).toBe("application/json");
        expect(options?.signal).toBe(controller.signal);
        return Response.json({ greeting: "Hello, Ada" });
      }),
    );
    expect(
      await makeClient().greet(
        { name: " Ada " },
        {
          headers: new Headers({ Authorization: "Bearer token" }),
          abortController: controller,
        },
      ),
    ).toEqual([{ greeting: "Hello, Ada" }, null]);
  });

  test("supports all body-bearing HTTP methods", async function () {
    const methods: string[] = [];
    spyOn(globalThis, "fetch").mockImplementation(
      asFetch(async function (_url, options) {
        methods.push(options?.method ?? "");
        return Response.json({ greeting: "Hello" });
      }),
    );
    const client = createClient({ baseUrl: new URL("https://example.com") })(
      function ({ request }) {
        return {
          post: request.post("/", "application/json")({ input, output }),
          put: request.put("/", "application/json")({ input, output }),
          patch: request.patch("/", "application/json")({ input, output }),
          delete: request.delete("/", "application/json")({ input, output }),
          options: request.options("/", "application/json")({ input, output }),
        };
      },
    );
    for (const method of [
      "post",
      "put",
      "patch",
      "delete",
      "options",
    ] as const) {
      expect(await client[method]({ name: "Ada" })).toEqual([
        { greeting: "Hello" },
        null,
      ]);
    }
    expect(methods).toEqual(["POST", "PUT", "PATCH", "DELETE", "OPTIONS"]);
  });

  test("validates input and JSON output", async function () {
    const fetch = spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ greeting: 1 }),
    );
    const [, inputError] = await makeClient().greet({ name: 123 } as never);
    expect(Array.isArray(inputError?.error)).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
    const [, outputError] = await makeClient().greet({ name: "Ada" });
    expect(Array.isArray(outputError?.error)).toBe(true);
  });

  test("returns a status message for HTTP errors", async function () {
    const fetch = spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ error: "missing" }, { status: 404 }),
    );
    expect(await makeClient().greet({ name: "Ada" })).toEqual([
      null,
      { status: 404, error: "Body yielied for a 404 status code" },
    ]);
    fetch.mockResolvedValue(new Response("unavailable", { status: 503 }));
    expect(await makeClient().text({})).toEqual([
      null,
      { status: 503, error: "Body yielied for a 503 status code" },
    ]);
  });

  test("reports malformed JSON and cancellation", async function () {
    const fetch = spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("not JSON"),
    );
    const [, error] = await makeClient().greet({ name: "Ada" });
    expect(error?.error).toBeInstanceOf(Error);
    const controller = new AbortController();
    controller.abort();
    fetch.mockImplementation(
      asFetch(async function (_url, options) {
        options?.signal?.throwIfAborted();
        return Response.json({ greeting: "unused" });
      }),
    );
    const [, aborted] = await makeClient().greet(
      { name: "Ada" },
      { abortController: controller },
    );
    expect(aborted?.error).toBe(controller.signal.reason);
  });

  test("HEAD and empty responses return appropriate values", async function () {
    const fetch = spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(null, { status: 204 }),
    );
    expect(await makeClient().check()).toEqual([undefined, null]);
    expect(await makeClient().text({})).toEqual(["", null]);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test("interoperates with createServer", async function () {
    const service = createExposedService()(function ({ layer, result }) {
      return {
        greet: layer({ input, output })(function ({ name }) {
          if (name === "missing") {
            return result.notFound("not found");
          }
          return result.ok({ greeting: `Hello, ${name}` });
        }),
      };
    });
    const server = createServer({ greetService: service });
    spyOn(globalThis, "fetch").mockImplementation(
      asFetch(async function (url, options) {
        let incoming: Request;
        if (url instanceof Request) {
          incoming = new Request(url, options);
        } else {
          incoming = new Request(String(url), options);
        }
        const serverUrl = new URL(incoming.url);
        serverUrl.pathname = serverUrl.pathname.replace(/^\/api/, "");
        return server.fetch(
          new Request(serverUrl.toString(), {
            method: incoming.method,
            headers: incoming.headers,
            body: await incoming.text(),
          }),
        );
      }),
    );
    expect(await makeClient().greet({ name: "Ada" })).toEqual([
      { greeting: "Hello, Ada" },
      null,
    ]);
    expect(await makeClient().greet({ name: "missing" })).toEqual([
      null,
      { status: 404, error: "Body yielied for a 404 status code" },
    ]);
  });
});
