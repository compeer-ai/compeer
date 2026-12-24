import { describe, expect, spyOn, test } from "bun:test";
import * as v from "valibot";
import {
  createCLI,
  createContext,
  createExposedService,
  createMcp,
  createMiddleware,
  createServer,
  createService,
  type Context,
} from "../index";

const schema = v.object({ role: v.string(), user: v.string() });
type RequestContext = Context<typeof schema>;

function authorize(context: RequestContext) {
  return createMiddleware({ context })(async function ({
    context,
    errorWithStatus,
    next,
  }) {
    await Promise.resolve();
    if (context.get("role") !== "admin") {
      return errorWithStatus(403)("Forbidden");
    }
    next();
  });
}

function initialize(role: string, user: string) {
  const context = createContext(schema);
  context.set("role", role);
  context.set("user", user);
  return context;
}

const exposed = createExposedService({ middleware: [authorize] })(function ({
  layer,
  result,
}) {
  return {
    greet: layer({
      input: v.object({ name: v.string() }),
      output: v.object({ message: v.string() }),
    })(function ({ name }, { context }) {
      return result.ok({ message: `${name}:${context.get("user")}` });
    }),
  };
});

function verifyIntegrationTypes() {
  // @ts-expect-error Middleware-protected layers require a context.
  exposed.greet({ name: "Ada" });
  exposed.greet(
    { name: "Ada" },
    // @ts-expect-error Context must have the middleware's schema.
    createContext(v.object({ missing: v.string() })),
  );
  // @ts-expect-error A protected service requires an entrypoint context factory.
  createServer({ exposed });
  createServer(
    { exposed },
    {
      // @ts-expect-error The entrypoint must create a compatible context.
      context: function () {
        return createContext(v.object({ wrong: v.string() }));
      },
    },
  );
  createExposedService({
    middleware: [
      // @ts-expect-error Exposed middleware must provide status-bearing errors.
      function (context: RequestContext) {
        return createMiddleware({ context })(function ({ error }) {
          return error("missing status");
        });
      },
    ],
  });
  // @ts-expect-error CLI protected services also require a context factory.
  createCLI({ exposed });
  // @ts-expect-error MCP protected services also require a context factory.
  createMcp("test", { exposed });
}

describe("service middleware integration", function () {
  test("runs middleware in order, shares context, and short-circuits", async function () {
    const calls: string[] = [];
    function first(context: RequestContext) {
      return createMiddleware({ context })(function ({ context, next }) {
        calls.push("first");
        context.set("user", "Ada");
        next();
      });
    }
    function second(context: RequestContext) {
      return createMiddleware({ context })(function ({ context, error }) {
        calls.push(context.get("user") ?? "unset");
        return error("blocked");
      });
    }
    function third(context: RequestContext) {
      return createMiddleware({ context })(function ({ next }) {
        calls.push("third");
        next();
      });
    }
    const service = createService({ middleware: [first, second, third] })(
      function ({ layer, result }) {
        return {
          run: layer({ input: v.object({ name: v.string() }) })(function () {
            calls.push("handler");
            return result.ok("done");
          }),
        };
      },
    );
    expect(
      await service.run({ name: "test" }, initialize("admin", "initial")),
    ).toEqual([null, "blocked"]);
    expect(calls).toEqual(["first", "Ada"]);
    calls.length = 0;
    const invalid = await service.run(
      { name: 1 } as never,
      initialize("admin", "initial"),
    );
    expect(invalid).toEqual([null, "blocked"]);
    expect(calls).toEqual(["first", "Ada"]);
  });

  test("exposed middleware runs before input validation", async function () {
    const invalid = { name: 1 } as never;
    expect(await exposed.greet(invalid, initialize("guest", "user"))).toEqual([
      null,
      { status: 403, error: "Forbidden" },
    ]);
    const [, error] = await exposed.greet(invalid, initialize("admin", "user"));
    expect(error?.status).toBe(400);
  });

  test("server isolates concurrent contexts and preserves middleware status", async function () {
    const server = createServer(
      { exposed },
      {
        context: async function (request) {
          await Promise.resolve();
          return initialize(
            request.headers.get("role") ?? "guest",
            request.headers.get("user") ?? "unknown",
          );
        },
      },
    );
    function request(role: string, user: string) {
      return server.fetch(
        new Request("http://localhost/exposed/greet", {
          method: "POST",
          headers: { role, user },
          body: JSON.stringify({ name: "Hello" }),
        }),
      );
    }
    const [one, two, denied] = await Promise.all([
      request("admin", "one"),
      request("admin", "two"),
      request("guest", "three"),
    ]);
    expect(await one.json()).toEqual({ message: "Hello:one" });
    expect(await two.json()).toEqual({ message: "Hello:two" });
    expect(denied.status).toBe(403);
    expect(await denied.json()).toEqual({ error: "Forbidden" });
  });

  test("server context factories can read the request body without consuming layer input", async function () {
    const server = createServer(
      { exposed },
      {
        context: async function (request) {
          const input = (await request.json()) as { name: string };
          return initialize("admin", input.name);
        },
      },
    );
    const response = await server.fetch(
      new Request("http://localhost/exposed/greet", {
        method: "POST",
        body: JSON.stringify({ name: "Ada" }),
      }),
    );
    expect(await response.json()).toEqual({ message: "Ada:Ada" });
  });

  test("local CLI creates context for each command invocation", async function () {
    let count = 0;
    const output = spyOn(console, "log").mockImplementation(function () {});
    try {
      const cli = createCLI(
        { exposed },
        {
          context: function () {
            count += 1;
            return initialize("admin", String(count));
          },
        },
      );
      await cli.parseAsync([
        "node",
        "cli",
        "exposed",
        "greet",
        "--name",
        "Hello",
      ]);
      await cli.parseAsync([
        "node",
        "cli",
        "exposed",
        "greet",
        "--name",
        "Hello",
      ]);
      expect(output.mock.calls).toEqual([
        [JSON.stringify({ message: "Hello:1" })],
        [JSON.stringify({ message: "Hello:2" })],
      ]);
    } finally {
      output.mockRestore();
    }
  });

  test("MCP creates context for tool calls", async function () {
    const mcp = createMcp(
      "test",
      { exposed },
      {
        context: function (request) {
          return initialize("admin", request.headers.get("user") ?? "missing");
        },
      },
    );
    const response = await mcp.fetch(
      new Request("http://localhost/mcp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          user: "mcp-user",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: { name: "exposed.greet", arguments: { name: "Hello" } },
        }),
      }),
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      result: { content: { text: string }[] };
    };
    expect(JSON.parse(body.result.content[0]!.text)).toEqual({
      message: "Hello:mcp-user",
    });
  });
});
