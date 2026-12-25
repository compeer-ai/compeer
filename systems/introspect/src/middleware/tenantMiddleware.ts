import { createMiddleware, inject } from "@compeer-ai/framework";
import { tenantContextSchema } from "@/schemas/tenantContextSchema";
import { database } from "@/utilities/database";

export const tenantMiddleware = inject({ context: tenantContextSchema })(
  function ({ context }) {
    return createMiddleware({ context })(async function ({
      context,
      middlewareResult,
      next,
      defer,
    }) {
      const tenantId = context.get("tenantId");
      if (!tenantId) {
        return middlewareResult.badRequest("A valid X-Tenant-Id is required");
      }
      const [db, error] = await database({ tenantId });
      if (error !== null) {
        return middlewareResult.internalServerError(
          "Unable to connect to tenant database",
        );
      }
      const previousDb = context.get("db");
      defer(function () {
        db.$client.close();
        if (previousDb) {
          context.set("db", previousDb);
        } else {
          context.delete("db");
        }
      });
      context.set("db", db);
      next();
    });
  },
);
