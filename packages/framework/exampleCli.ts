import * as v from "valibot";
import { createCLI, createExposedService } from "./index";

const greetings = createExposedService({})(function ({ layer, result }) {
  return {
    greet: layer({
      input: v.object({
        name: v.pipe(v.string(), v.trim(), v.minLength(1)),
        count: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1)), 1),
        excited: v.optional(v.boolean(), false),
        tags: v.optional(v.array(v.string()), []),
      }),
      output: v.object({
        message: v.string(),
        tags: v.array(v.string()),
      }),
    })(function ({ name, count, excited, tags }) {
      if (name.toLowerCase() === "admin") {
        return result.badRequest("That name is reserved.");
      }

      const greeting = `Hello, ${name}${excited ? "!" : "."}`;
      return result.ok({
        message: Array(count).fill(greeting).join(" "),
        tags,
      });
    }),
  };
});

const cli = createCLI({ greetings });
await cli.parseAsync(process.argv);
