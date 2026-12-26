import { createExposedService } from "@compeer-ai/framework";
import { createClient } from "@tursodatabase/api";
import * as v from "valibot";
import { libsqlAdminClient } from "@/clients/libsqlAdminClient";
import { tenantIdSchema } from "@/schemas/tenantIdSchema";
import { environmentVariablesService } from "@/services/environmentVariablesService";

export const multitenancyService = createExposedService({
  services: {
    environmentVariablesService,
    libsqlAdminClient,
  },
})(function ({ layer, result }) {
  return {
    createTursoDatabase: layer({
      input: v.object({
        name: tenantIdSchema,
        group: v.optional(v.pipe(v.string(), v.minLength(1)), "default"),
      }),
      output: v.object({
        database: v.object({
          id: v.string(),
          name: v.string(),
          hostname: v.string(),
        }),
      }),
    })(async function ({ name, group }, { services }) {
      const [org, orgError] =
        await services.environmentVariablesService.retrieve({
          key: "TURSO_ORG_NAME",
        });
      if (orgError !== null) {
        return result.internalServerError(orgError);
      }
      const [token, tokenError] =
        await services.environmentVariablesService.retrieve({
          key: "TURSO_API_TOKEN",
        });
      if (tokenError !== null) {
        return result.internalServerError(tokenError);
      }
      if (!org || !token) {
        return result.internalServerError(
          "TURSO_ORG_NAME and TURSO_API_TOKEN must be set",
        );
      }

      try {
        const client = createClient({ org, token });
        const database = await client.databases.create(name, { group });
        return result.ok({ database });
      } catch (error) {
        return result.internalServerError(
          error instanceof Error ? error.message : String(error),
        );
      }
    }),
    createSelfHostedDatabase: layer({
      input: v.object({
        name: tenantIdSchema,
        dumpUrl: v.optional(v.pipe(v.string(), v.url())),
      }),
      output: v.object({ created: v.boolean() }),
    })(async function ({ name, dumpUrl }, { services }) {
      if (!services.libsqlAdminClient) {
        return result.internalServerError(
          'Context value "libsqlAdminUrl" is missing',
        );
      }

      const [, error] = await services.libsqlAdminClient.createNamespace(name)({
        dump_url: dumpUrl,
      });
      if (error !== null) {
        return result.internalServerError(error);
      }
      return result.ok({ created: true });
    }),
  };
});
