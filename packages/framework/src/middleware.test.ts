import { describe, expect, test } from "bun:test";
import * as v from "valibot";
import { createContext, createMiddleware } from "../index";

const schema = v.object({
  userRole: v.pipe(v.string(), v.trim()),
  userId: v.string(),
  count: v.pipe(v.string(), v.transform(Number)),
});

function verifyTypes() {
  const context = createContext(schema);
  context.set("count", "1");
  const count: number | undefined = context.get("count");
  // @ts-expect-error Unknown context keys are rejected.
  context.get("missing");
  // @ts-expect-error Context values must match the input schema.
  context.set("count", 1);
  // @ts-expect-error Context schemas must be objects.
  createContext(v.string());
  return count;
}

describe("createContext", function () {
  test("validates and transforms values and isolates instances", function () {
    const context = createContext(schema);
    const other = createContext(schema);
    expect(context.get("userRole")).toBeUndefined();
    context.set("userRole", " admin ");
    context.set("count", "42");
    expect(context.get("userRole")).toBe("admin");
    expect(context.get("count")).toBe(42);
    expect(other.get("userRole")).toBeUndefined();
    expect(function () {
      context.set("userRole", 1 as never);
    }).toThrow();
    expect(context.get("userRole")).toBe("admin");
    expect(function () {
      context.set("missing" as never, "value" as never);
    }).toThrow("Unknown context key");
  });

  test("requires an object schema and supports object rest schemas", function () {
    expect(function () {
      createContext(v.string() as never);
    }).toThrow("Context schema must be an object schema");
    const context = createContext(v.objectWithRest({}, v.number()));
    context.set("extra", 42);
    expect(context.get("extra")).toBe(42);
  });
});

describe("createMiddleware", function () {
  test("returns continuation and errors from the handler", async function () {
    const context = createContext(schema);
    const authorize = createMiddleware({ context })(function ({
      context: middlewareContext,
      error,
      next,
    }) {
      if (middlewareContext.get("userRole") !== "admin") {
        return error("Invalid role");
      }
      middlewareContext.set("userId", "authorized");
      next();
    });
    expect(await authorize()).toEqual([null, "Invalid role"]);
    context.set("userRole", "admin");
    expect(await authorize()).toEqual([undefined, null]);
    expect(context.get("userId")).toBe("authorized");
  });

  test("awaits async handlers and requires a new continuation per invocation", async function () {
    const context = createContext(schema);
    let shouldContinue = true;
    const middleware = createMiddleware({ context })(async function ({ next }) {
      await Promise.resolve();
      if (shouldContinue) {
        next();
      }
    });
    expect(await middleware()).toEqual([undefined, null]);
    shouldContinue = false;
    await expect(middleware()).rejects.toThrow("must call next()");
  });

  test("returned errors take precedence over next", async function () {
    const context = createContext(schema);
    const middleware = createMiddleware({ context })(function ({
      next,
      error,
    }) {
      next();
      return error("stopped");
    });
    expect(await middleware()).toEqual([null, "stopped"]);
  });

  test("returns developer-selected status and error details", async function () {
    const context = createContext(schema);
    const middleware = createMiddleware({ context })(function ({
      errorWithStatus,
    }) {
      return errorWithStatus(403)("Invalid role");
    });
    const outcome: Promise<
      [void, null] | [null, { status: number; error: string }]
    > = middleware();
    expect(await outcome).toEqual([
      null,
      { status: 403, error: "Invalid role" },
    ]);
  });
});
