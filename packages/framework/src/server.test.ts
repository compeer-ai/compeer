import { describe, expect, spyOn, test } from "bun:test";
import * as v from "valibot";
import { createExposedService } from "./exposedService";
import { createServer } from "./server";

describe("createServerCLI", function () {
  test("sends commands to the configured hosted endpoint", async function () {
    const service = createExposedService()(function ({ layer, result }) {
      return {
        greet: layer({
          input: v.object({ name: v.string() }),
          output: v.object({ message: v.string() }),
        })(function ({ name }) {
          return result.ok({ message: `Hello ${name}` });
        }),
      };
    });
    const server = createServer({ service });
    const requests: { path: string; method: string; body: unknown }[] = [];
    const listener = Bun.serve({
      port: 0,
      async fetch(request) {
        const url = new URL(request.url);
        requests.push({
          path: url.pathname,
          method: request.method,
          body: await request.clone().json(),
        });
        url.pathname = url.pathname.replace(/^\/api/, "");
        return server.fetch(new Request(url.toString(), request));
      },
    });
    const log = spyOn(console, "log").mockImplementation(function () {});
    try {
      const endpoint = `${listener.url.origin}/api`;
      const cli = server.createServerCLI(endpoint);
      expect(server.createServerCLI(endpoint)).not.toBe(cli);
      expect("cli" in server).toBe(false);
      await cli.parseAsync(["service", "greet", "--name", "Ada"], {
        from: "user",
      });
      expect(requests).toEqual([
        {
          path: "/api/service/greet",
          method: "POST",
          body: { name: "Ada" },
        },
      ]);
      expect(log).toHaveBeenCalledWith('{"message":"Hello Ada"}');
    } finally {
      log.mockRestore();
      listener.stop(true);
    }
  });
});
