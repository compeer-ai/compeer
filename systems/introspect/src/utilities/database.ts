import { createUtility } from "@compeer-ai/framework";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as v from "valibot";
import { environmentVariablesService } from "@/services/environmentVariablesService";
import * as schema from "@/utilities/tables";

export const tenantIdSchema = v.pipe(
  v.string(),
  v.regex(/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/),
);

export const database = createUtility(v.object({ tenantId: tenantIdSchema }), {
  services: { environmentVariablesService },
})(async function ({ tenantId }, { result, services }) {
  const [template, templateError] =
    await services.environmentVariablesService.retrieve({
      key: "TURSO_DATABASE_URL",
    });
  if (templateError !== null) {
    return result.error(templateError);
  }
  if (template === null || !template.includes("{tenantId}")) {
    return result.error("TURSO_DATABASE_URL must contain {tenantId}");
  }
  const [authToken, authTokenError] =
    await services.environmentVariablesService.retrieve({
      key: "TURSO_AUTH_TOKEN",
    });
  if (authTokenError !== null) {
    return result.error(authTokenError);
  }
  try {
    const url = template.replaceAll("{tenantId}", tenantId);
    const client = createClient({
      url,
      authToken: authToken ?? undefined,
    });
    return result.ok(drizzle({ client, schema }));
  } catch (error) {
    return result.error(error instanceof Error ? error.message : String(error));
  }
});

export type Database = NonNullable<Awaited<ReturnType<typeof database>>[0]>;
