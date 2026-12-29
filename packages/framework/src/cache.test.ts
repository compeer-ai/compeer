import { expect, test } from "bun:test";
import * as v from "valibot";
import {
  cacheInterface,
  createExposedService,
  createInterface,
  createMiddleware,
  createService,
  inject,
} from "../index";
import type { CacheHit, CacheService } from "./cache";
import { createContext } from "./context";
import { result, type Result } from "./result";

function createMemoryCache() {
  const values = new Map<string, unknown>();
  let gets = 0;
  let adds = 0;
  let invalidations = 0;
  const cache: CacheService = {
    get(input) {
      gets += 1;
      if (!values.has(input.key)) {
        return result.ok({ hit: false } satisfies CacheHit);
      }
      return result.ok({
        hit: true,
        value: values.get(input.key),
      } satisfies CacheHit);
    },
    add(input) {
      adds += 1;
      values.set(input.key, input.value);
      return result.ok(undefined);
    },
    invalidateByKey(input) {
      invalidations += 1;
      values.delete(input.key);
      return result.ok(undefined);
    },
  };
  return {
    cache,
    values,
    getStats() {
      return { gets, adds, invalidations };
    },
  };
}

test("caches successful layer results and invalidates by typed input", async function () {
  const memory = createMemoryCache();
  let calls = 0;
  const service = createService({ cache: memory.cache })(function ({
    layer,
    result,
  }) {
    return {
      greet: layer({
        input: v.object({ name: v.string() }),
      })(function ({ name }) {
        calls += 1;
        return result.ok(`Hello ${name}`);
      }),
    };
  });

  const [first] = await service.greet({ name: "Ada" });
  const [second] = await service.greet({ name: "Ada" });
  expect(first).toBe("Hello Ada");
  expect(second).toBe("Hello Ada");
  expect(calls).toBe(1);
  expect(memory.getStats()).toEqual({ gets: 2, adds: 1, invalidations: 0 });

  const [, invalidateError] = await service.greet.invalidate({ name: "Ada" });
  expect(invalidateError).toBeNull();
  expect(memory.getStats().invalidations).toBe(1);

  const [third] = await service.greet({ name: "Ada" });
  expect(third).toBe("Hello Ada");
  expect(calls).toBe(2);
});

test("supports opting out a layer from caching", async function () {
  const memory = createMemoryCache();
  let calls = 0;
  const service = createService({ cache: memory.cache })(function ({
    layer,
    result,
  }) {
    return {
      uncached: layer({
        input: v.object({ value: v.string() }),
        cache: false,
      })(function ({ value }) {
        calls += 1;
        return result.ok(value);
      }),
    };
  });

  await service.uncached({ value: "x" });
  await service.uncached({ value: "x" });
  expect(calls).toBe(2);
  expect(memory.getStats()).toEqual({ gets: 0, adds: 0, invalidations: 0 });
  expect("invalidate" in service.uncached).toBe(false);
});

test("fails open when cache reads or writes fail", async function () {
  const cache: CacheService = {
    get() {
      return result.error("unavailable");
    },
    add() {
      return result.error("unavailable");
    },
    invalidateByKey() {
      return result.error("unavailable");
    },
  };
  let calls = 0;
  const service = createService({ cache })(function ({ layer, result }) {
    return {
      get: layer({
        input: v.object({ id: v.string() }),
      })(function ({ id }) {
        calls += 1;
        return result.ok(id);
      }),
    };
  });

  const [value, error] = await service.get({ id: "one" });
  expect(value).toBe("one");
  expect(error).toBeNull();
  expect(calls).toBe(1);

  const [, invalidateError] = await service.get.invalidate({ id: "one" });
  expect(invalidateError).toBe("unavailable");
});

test("does not cache errors and runs middleware before cache hits", async function () {
  const memory = createMemoryCache();
  let calls = 0;
  let middlewareCalls = 0;
  const middleware = function (
    context: ReturnType<
      typeof createContext<
        v.ObjectSchema<{ role: v.StringSchema<undefined> }, undefined>
      >
    >,
  ) {
    return createMiddleware({ context })(function ({ context, error, next }) {
      middlewareCalls += 1;
      if (context.get("role") !== "admin") {
        return error("Forbidden");
      }
      next();
    });
  };
  const service = createService({
    cache: memory.cache,
    middleware: [middleware],
  })(function ({ layer, result }) {
    return {
      fail: layer({
        input: v.object({ id: v.string() }),
      })(function () {
        calls += 1;
        return result.error("failed");
      }),
      ok: layer({
        input: v.object({ id: v.string() }),
      })(function ({ id }) {
        calls += 1;
        return result.ok(id);
      }),
    };
  });

  const admin = createContext(v.object({ role: v.string() }));
  admin.set("role", "admin");
  const guest = createContext(v.object({ role: v.string() }));
  guest.set("role", "guest");

  const [, error] = await service.fail({ id: "one" }, admin);
  expect(error).toBe("failed");
  expect(calls).toBe(1);
  expect(memory.getStats().adds).toBe(0);

  const [value] = await service.ok({ id: "two" }, admin);
  expect(value).toBe("two");
  const [cached] = await service.ok({ id: "two" }, admin);
  expect(cached).toBe("two");
  expect(memory.getStats().adds).toBe(1);

  const [, forbidden] = await service.ok({ id: "two" }, guest);
  expect(forbidden).toBe("Forbidden");
  expect(middlewareCalls).toBe(4);
});

test("exposes invalidation on bound nested services", async function () {
  const memory = createMemoryCache();
  let calls = 0;
  const leaf = createService({ cache: memory.cache })(function ({
    layer,
    result,
  }) {
    return {
      get: layer({
        input: v.object({ id: v.string() }),
      })(function ({ id }) {
        calls += 1;
        return result.ok(id);
      }),
    };
  });
  const parent = createService({ services: { leaf } })(function ({
    layer,
    result,
  }) {
    return {
      get: layer({
        input: v.object({ id: v.string() }),
      })(async function ({ id }, { services }) {
        const [value] = await services.leaf.get({ id });
        return result.ok(value);
      }),
      invalidate: layer({
        input: v.object({ id: v.string() }),
      })(async function ({ id }, { services }) {
        const [, error] = await services.leaf.get.invalidate({ id });
        if (error !== null) {
          return result.error(error);
        }
        return result.ok(undefined);
      }),
    };
  });

  await parent.get({ id: "a" });
  await parent.get({ id: "a" });
  expect(calls).toBe(1);
  await parent.invalidate({ id: "a" });
  await parent.get({ id: "a" });
  expect(calls).toBe(2);
});

test("supports an injected cache service", async function () {
  const memory = createMemoryCache();
  const injectedCache = inject({
    context: function (_context: unknown) {
      return memory.cache;
    },
  })(function ({ context }) {
    return context;
  });
  let calls = 0;
  const service = createService({ cache: injectedCache })(function ({
    layer,
    result,
  }) {
    return {
      get: layer({
        input: v.object({ id: v.string() }),
      })(function ({ id }) {
        calls += 1;
        return result.ok(id);
      }),
    };
  });

  await service.get({ id: "one" }, memory.cache);
  await service.get({ id: "one" }, memory.cache);
  expect(calls).toBe(1);
});

test("caches exposed service output and revalidates hits", async function () {
  const memory = createMemoryCache();
  let calls = 0;
  const service = createExposedService({ cache: memory.cache })(function ({
    layer,
    result,
  }) {
    return {
      get: layer({
        input: v.object({ id: v.string() }),
        output: v.object({ value: v.number() }),
      })(function ({ id }) {
        calls += 1;
        return result.ok({ value: id.length });
      }),
    };
  });

  const [first] = await service.get({ id: "abc" });
  expect(first).toEqual({ value: 3 });
  memory.values.set(JSON.stringify({ id: "abc" }), { value: "invalid" });
  const [second] = await service.get({ id: "abc" });
  expect(second).toEqual({ value: 3 });
  expect(calls).toBe(2);
});

test("accepts a cache service implemented through the cache interface", async function () {
  const values = new Map<string, unknown>();
  const cacheService = createService({ implements: cacheInterface })(function ({
    implement,
    result,
  }) {
    return {
      get: implement.get(function ({ key }) {
        if (!values.has(key)) {
          return result.ok({ hit: false } as const);
        }
        return result.ok({ hit: true as const, value: values.get(key) });
      }),
      add: implement.add(function ({ key, value }) {
        values.set(key, value);
        return result.ok(undefined);
      }),
      invalidateByKey: implement.invalidateByKey(function ({ key }) {
        values.delete(key);
        return result.ok(undefined);
      }),
    };
  });
  let calls = 0;
  const service = createService({ cache: cacheService })(function ({
    layer,
    result,
  }) {
    return {
      get: layer({
        input: v.object({ id: v.string() }),
      })(function ({ id }) {
        calls += 1;
        return result.ok(id);
      }),
    };
  });

  await service.get({ id: "one" });
  await service.get({ id: "one" });
  expect(calls).toBe(1);
  await service.get.invalidate({ id: "one" });
  await service.get({ id: "one" });
  expect(calls).toBe(2);
});

test("implements a regular service interface with output validation", async function () {
  const greeterInterface = createInterface()(function ({ layer }) {
    return {
      greet: layer({
        input: v.object({ name: v.string() }),
        output: v.pipe(
          v.string(),
          v.transform(function (value) {
            return value.toUpperCase();
          }),
        ),
      }),
      ping: layer({
        input: v.object({}),
      }),
    };
  });
  const greeter = createService({ implements: greeterInterface })(function ({
    implement,
    result,
  }) {
    return {
      greet: implement.greet(function ({ name }) {
        return result.ok(`hello ${name}`);
      }),
      ping: implement.ping(function () {
        return result.ok("pong");
      }),
    };
  });

  const [greeting, greetingError] = await greeter.greet({ name: "ada" });
  expect(greetingError).toBeNull();
  expect(greeting).toBe("HELLO ADA");
  const [pong] = await greeter.ping({});
  expect(pong).toBe("pong");

  const invalid = createService({ implements: greeterInterface })(function ({
    implement,
    result,
  }) {
    return {
      greet: implement.greet(function () {
        return result.ok(123 as never);
      }),
      ping: implement.ping(function () {
        return result.ok(undefined);
      }),
    };
  });
  const [, invalidError] = await invalid.greet({ name: "ada" });
  expect(invalidError).not.toBeNull();
});

test("implements an exposed service interface", async function () {
  const greeterInterface = createInterface()(function ({ layer }) {
    return {
      greet: layer({
        input: v.object({ name: v.string() }),
        output: v.object({ message: v.string() }),
      }),
    };
  });
  const greeter = createExposedService({ implements: greeterInterface })(
    function ({ implement, result }) {
      return {
        greet: implement.greet(function ({ name }) {
          return result.ok({ message: `hello ${name}` });
        }),
      };
    },
  );

  const [value, error] = await greeter.greet({ name: "ada" });
  expect(error).toBeNull();
  expect(value).toEqual({ message: "hello ada" });
});
