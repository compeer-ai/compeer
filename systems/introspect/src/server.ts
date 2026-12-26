import { createContext, createServer } from "@compeer-ai/framework";
import * as v from "valibot";
import { ciRunService } from "@/services/ciRunService";
import { instanceService } from "@/services/instanceService";
import { introspectionService } from "@/services/introspectionService";
import { multitenancyService } from "@/services/multitenancyService";
import { serverContextSchema } from "@/schemas/serverContextSchema";
import { tenantIdSchema } from "@/schemas/tenantIdSchema";

export const server = createServer(
  { ciRunService, instanceService, introspectionService, multitenancyService },
  {
    context: function (request) {
      const context = createContext(serverContextSchema);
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
