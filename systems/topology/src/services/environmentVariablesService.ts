import { createService } from "@compeer-ai/core/service";
import * as v from "valibot";

export const environmentVariablesService = createService()(function ({
  layer,
  result,
}) {
  return {
    retrieve: layer({
      input: v.object({ key: v.pipe(v.string(), v.minLength(1)) }),
    })(function ({ key }) {
      const value = process.env[key];
      if (value === undefined) {
        return result.error(`Environment variable "${key}" is not set`);
      }
      return result.ok(value);
    }),
  };
});
