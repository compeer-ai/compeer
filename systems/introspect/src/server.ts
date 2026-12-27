import { createContext, createServer } from "@compeer-ai/framework";
import * as v from "valibot";
import { ciRunExposedService } from "@/services/ciRunExposedService";
import { instanceExposedService } from "@/services/instanceExposedService";
import { introspectionExposedService } from "@/services/introspectionExposedService";
import { multitenancyExposedService } from "@/services/multitenancyExposedService";
import { serverContextSchema } from "@/schemas/serverContextSchema";
import { tenantIdSchema } from "@/schemas/tenantIdSchema";
import type { IntrospectionStorage } from "@/schemas/introspectionStorageSchema";

export function createIntrospectServer(
  introspectionStorage?: IntrospectionStorage,
) {
  return createServer(
    {
      ciRunExposedService,
      instanceExposedService,
      introspectionExposedService,
      multitenancyExposedService,
    },
    {
      context: function (request) {
        const context = createContext(serverContextSchema);
        if (introspectionStorage) {
          context.set("introspectionStorage", introspectionStorage);
        }
        const tenantId = request.headers.get("x-tenant-id");
        if (tenantId && v.safeParse(tenantIdSchema, tenantId).success) {
          context.set("tenantId", tenantId);
        }
        const adminUrl = process.env.LIBSQL_ADMIN_URL;
        if (adminUrl) {
          context.set("libsqlAdminUrl", adminUrl);
        }
        return context;
      },
    },
  );
}

export const server = createIntrospectServer();
