import { createExposedService } from "@compeer-ai/framework";
import { eq } from "drizzle-orm";
import * as v from "valibot";
import { database } from "@/utilities/database";
import { multitenancy } from "@/utilities/tables";

export const multitenancyExposedService = createExposedService({
  utilities: { database },
})(function ({ layer, result }) {
  return {
    onboard: layer({
      input: v.object({ name: v.pipe(v.string(), v.trim(), v.minLength(1)) }),
      output: v.object({ id: v.pipe(v.string(), v.uuid()), name: v.string() }),
    })(async function ({ name }, { utilities }) {
      const [db, error] = await utilities.database({ tenantId: "internal" });
      if (error !== null) {
        return result.internalServerError(error);
      }
      try {
        const id = crypto.randomUUID();
        await db.insert(multitenancy).values({ id, name });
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
    })(async function ({ id }, { utilities }) {
      const [db, error] = await utilities.database({ tenantId: "internal" });
      if (error !== null) {
        return result.internalServerError(error);
      }
      try {
        const deleted = await db
          .delete(multitenancy)
          .where(eq(multitenancy.id, id))
          .returning({ id: multitenancy.id });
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
