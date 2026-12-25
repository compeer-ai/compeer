import { createContext, createServer } from "@compeer-ai/framework";
import * as v from "valibot";
import { ciRunService } from "@/services/ciRunService";
import { instanceService } from "@/services/instanceService";
import { introspectionService } from "@/services/introspectionService";
import { tenantContextSchema } from "@/schemas/tenantContextSchema";
import { tenantIdSchema } from "@/schemas/tenantIdSchema";

export const server = createServer(
  { ciRunService, instanceService, introspectionService },
  {
    context: function (request) {
      const context = createContext(tenantContextSchema);
      const tenantId = request.headers.get("x-tenant-id");
      if (tenantId && v.safeParse(tenantIdSchema, tenantId).success) {
        context.set("tenantId", tenantId);
      }
      return context;
    },
  },
);
