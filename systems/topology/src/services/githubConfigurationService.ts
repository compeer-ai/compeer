import { createService } from "@compeer-ai/framework";
import * as v from "valibot";
import { environmentVariablesService } from "@/services/environmentVariablesService";

export const githubConfigurationService = createService({
  services: { environmentVariablesService },
})(function ({ layer, result }) {
  return {
    retrieve: layer({
      input: v.object({
        key: v.picklist([
          "GITHUB_APP_ID",
          "GITHUB_APP_PRIVATE_KEY",
          "GITHUB_APP_SLUG",
          "GITHUB_WEBHOOK_SECRET",
          "TOPOLOGY_PUBLIC_URL",
        ]),
      }),
    })(async function ({ key }, { services }) {
      const [value, error] =
        await services.environmentVariablesService.retrieve({ key });
      if (error !== null) {
        return result.error(error);
      }
      if (value === null) {
        return result.error(`Environment variable "${key}" is not set`);
      }
      return result.ok(value);
    }),
  };
});
