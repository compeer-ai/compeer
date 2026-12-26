import { createExposedService } from "@compeer-ai/framework";
import { createClient } from "@tursodatabase/api";
import { eq } from "drizzle-orm";
import * as v from "valibot";
import { libsqlAdminClient } from "@/clients/libsqlAdminClient";
import { environmentVariablesService } from "@/services/environmentVariablesService";
import { database } from "@/utilities/database";
import { tenant } from "@/utilities/tables";

const onboardInput = v.object({
  name: v.pipe(v.string(), v.trim(), v.minLength(1)),
});
const onboardOutput = v.object({
  id: v.pipe(v.string(), v.uuid()),
  name: v.string(),
});
const offboardInput = v.object({ id: v.pipe(v.string(), v.uuid()) });
const offboardOutput = v.object({ deleted: v.boolean() });

export const multitenancyExposedService = createExposedService({
  utilities: { database },
  services: { libsqlAdminClient, environmentVariablesService },
})(function ({ layer, result }) {
  return {
    onboardSelfHosted: layer({ input: onboardInput, output: onboardOutput })(
      async function ({ name }, { utilities, services }) {
        if (!services.libsqlAdminClient) {
          return result.internalServerError(
            'Context value "libsqlAdminUrl" is missing',
          );
        }
        const [db, error] = await utilities.database({ tenantId: "internal" });
        if (error !== null) {
          return result.internalServerError(error);
        }
        try {
          const record = await db.transaction(async function (tx) {
            const [record] = await tx
              .insert(tenant)
              .values({ name })
              .returning();
            if (!services.libsqlAdminClient) {
              throw new Error('Context value "libsqlAdminUrl" is missing');
            }
            const [, createError] =
              await services.libsqlAdminClient.createNamespace(record.id)({});
            if (createError !== null) {
              throw new Error(JSON.stringify(createError));
            }
            return record;
          });
          return result.ok(record);
        } catch (error) {
          return result.internalServerError(
            error instanceof Error ? error.message : String(error),
          );
        } finally {
          db.$client.close();
        }
      },
    ),
    onboardCloud: layer({ input: onboardInput, output: onboardOutput })(
      async function ({ name }, { utilities, services }) {
        const [org, orgError] =
          await services.environmentVariablesService.retrieve({
            key: "TURSO_ORG_NAME",
          });
        if (orgError !== null || !org) {
          return result.internalServerError(
            orgError ?? "TURSO_ORG_NAME must be set",
          );
        }
        const [token, tokenError] =
          await services.environmentVariablesService.retrieve({
            key: "TURSO_API_TOKEN",
          });
        if (tokenError !== null || !token) {
          return result.internalServerError(
            tokenError ?? "TURSO_API_TOKEN must be set",
          );
        }
        const [db, error] = await utilities.database({ tenantId: "internal" });
        if (error !== null) {
          return result.internalServerError(error);
        }
        try {
          const record = await db.transaction(async function (tx) {
            const [record] = await tx
              .insert(tenant)
              .values({ name })
              .returning();
            const { databases } = createClient({ org, token });
            await databases.create(record.id, {
              group: "default",
            });
            return record;
          });
          return result.ok(record);
        } catch (error) {
          return result.internalServerError(
            error instanceof Error ? error.message : String(error),
          );
        } finally {
          db.$client.close();
        }
      },
    ),
    offboardSelfHosted: layer({ input: offboardInput, output: offboardOutput })(
      async function ({ id }, { utilities, services }) {
        if (!services.libsqlAdminClient) {
          return result.internalServerError(
            'Context value "libsqlAdminUrl" is missing',
          );
        }
        const [db, error] = await utilities.database({ tenantId: "internal" });
        if (error !== null) {
          return result.internalServerError(error);
        }
        try {
          const existing = await db
            .select({ id: tenant.id })
            .from(tenant)
            .where(eq(tenant.id, id));
          if (!existing.length) {
            return result.notFound("Tenant not found");
          }
          const [, deleteError] =
            await services.libsqlAdminClient.deleteNamespace(id)();
          if (deleteError !== null) {
            return result.internalServerError(deleteError);
          }
          const deleted = await db
            .delete(tenant)
            .where(eq(tenant.id, id))
            .returning({ id: tenant.id });
          if (!deleted.length) {
            return result.notFound("Tenant not found");
          }
          return result.ok({ deleted: true });
        } finally {
          db.$client.close();
        }
      },
    ),
    offboardCloud: layer({ input: offboardInput, output: offboardOutput })(
      async function ({ id }, { utilities, services }) {
        const [org, orgError] =
          await services.environmentVariablesService.retrieve({
            key: "TURSO_ORG_NAME",
          });
        if (orgError !== null || !org) {
          return result.internalServerError(
            orgError ?? "TURSO_ORG_NAME must be set",
          );
        }
        const [token, tokenError] =
          await services.environmentVariablesService.retrieve({
            key: "TURSO_API_TOKEN",
          });
        if (tokenError !== null || !token) {
          return result.internalServerError(
            tokenError ?? "TURSO_API_TOKEN must be set",
          );
        }
        const [db, error] = await utilities.database({ tenantId: "internal" });
        if (error !== null) {
          return result.internalServerError(error);
        }
        try {
          const existing = await db
            .select({ id: tenant.id })
            .from(tenant)
            .where(eq(tenant.id, id));
          if (!existing.length) {
            return result.notFound("Tenant not found");
          }
          const { databases } = createClient({ org, token });
          const deleted = await db.transaction(async function (tx) {
            const [, rows] = await Promise.all([
              databases.delete(id),
              tx
                .delete(tenant)
                .where(eq(tenant.id, id))
                .returning({ id: tenant.id }),
            ]);
            return rows;
          });
          if (!deleted.length) {
            return result.notFound("Tenant not found");
          }
          return result.ok({ deleted: true });
        } finally {
          db.$client.close();
        }
      },
    ),
  };
});
