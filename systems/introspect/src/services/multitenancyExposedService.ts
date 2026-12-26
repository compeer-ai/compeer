import { createExposedService } from "@compeer-ai/framework";
import { createClient } from "@tursodatabase/api";
import { eq } from "drizzle-orm";
import * as v from "valibot";
import { libsqlAdminClient } from "@/clients/libsqlAdminClient";
import { environmentVariablesService } from "@/services/environmentVariablesService";
import { database } from "@/utilities/database";
import { tenant } from "@/utilities/tables";

export const multitenancyExposedService = createExposedService({
  utilities: { database },
  services: { libsqlAdminClient, environmentVariablesService },
})(function ({ layer, result }) {
  return {
    onboard: layer({
      input: v.object({ name: v.pipe(v.string(), v.trim(), v.minLength(1)) }),
      output: v.object({ id: v.pipe(v.string(), v.uuid()), name: v.string() }),
    })(async function ({ name }, { utilities, services }) {
      const [db, error] = await utilities.database({ tenantId: "internal" });
      if (error !== null) {
        return result.internalServerError(error);
      }
      try {
        const id = crypto.randomUUID();
        let removeDatabase: () => Promise<void>;
        if (services.libsqlAdminClient) {
          const [, createError] =
            await services.libsqlAdminClient.createNamespace(id)({});
          if (createError !== null) {
            return result.internalServerError(createError);
          }
          removeDatabase = async function () {
            const [, deleteError] =
              await services.libsqlAdminClient!.deleteNamespace(id)();
            if (deleteError !== null) {
              throw new Error(JSON.stringify(deleteError));
            }
          };
        } else {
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
          const client = createClient({ org, token });
          await client.databases.create(id, { group: "default" });
          removeDatabase = async function () {
            await client.databases.delete(id);
          };
        }
        try {
          await db.insert(tenant).values({ id, name });
        } catch (insertError) {
          try {
            await removeDatabase();
          } catch (cleanupError) {
            return result.internalServerError(
              `Tenant registration failed: ${String(insertError)}; database cleanup failed: ${String(cleanupError)}`,
            );
          }
          throw insertError;
        }
        return result.ok({ id, name });
      } catch (error) {
        return result.internalServerError(
          error instanceof Error ? error.message : String(error),
        );
      } finally {
        db.$client.close();
      }
    }),
    offboard: layer({
      input: v.object({ id: v.pipe(v.string(), v.uuid()) }),
      output: v.object({ deleted: v.boolean() }),
    })(async function ({ id }, { utilities, services }) {
      const [db, error] = await utilities.database({ tenantId: "internal" });
      if (error !== null) {
        return result.internalServerError(error);
      }
      try {
        const existing = await db
          .select({ id: tenant.id })
          .from(tenant)
          .where(eq(tenant.id, id));
        if (existing.length === 0) {
          return result.notFound("Tenant not found");
        }
        if (services.libsqlAdminClient) {
          const [, deleteError] =
            await services.libsqlAdminClient.deleteNamespace(id)();
          if (deleteError !== null) {
            return result.internalServerError(deleteError);
          }
        } else {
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
          await createClient({ org, token }).databases.delete(id);
        }
        const deleted = await db
          .delete(tenant)
          .where(eq(tenant.id, id))
          .returning({ id: tenant.id });
        if (deleted.length === 0) {
          return result.notFound("Tenant not found");
        }
        return result.ok({ deleted: true });
      } catch (error) {
        return result.internalServerError(
          error instanceof Error ? error.message : String(error),
        );
      } finally {
        db.$client.close();
      }
    }),
  };
});
