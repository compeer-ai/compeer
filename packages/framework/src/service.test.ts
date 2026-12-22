import { describe, expect, test } from "bun:test";
import * as v from "valibot";
import { createExposedService, createService } from "../index";

describe("service factories without dependencies", function () {
  test("creates a service with empty utilities and repositories", async function () {
    const service = createService()(function ({ layer, result, repositories }) {
      return {
        inspect: layer({ input: v.object({}) })(function ({ utilities }) {
          return result.ok({ utilities, repositories });
        }),
      };
    });
    expect(await service.inspect({})).toEqual([
      { utilities: {}, repositories: {} },
      null,
    ]);
  });

  test("creates an exposed service with empty utilities", async function () {
    const service = createExposedService()(function ({ layer, result }) {
      return {
        inspect: layer({ input: v.object({}), output: v.object({}) })(
          function ({ utilities }) {
            return result.ok(utilities);
          },
        ),
      };
    });
    expect(await service.inspect({})).toEqual([{}, null]);
  });

  test("validates and transforms the named input schema", async function () {
    const service = createService()(function ({ layer, result }) {
      return {
        greet: layer({
          input: v.object({
            name: v.pipe(v.string(), v.trim(), v.minLength(1)),
          }),
        })(function ({ name }) {
          return result.ok(name);
        }),
      };
    });
    expect(await service.greet({ name: " Ada " })).toEqual(["Ada", null]);
    const [, error] = await service.greet({ name: " " });
    expect(error).not.toBeNull();
  });
});
