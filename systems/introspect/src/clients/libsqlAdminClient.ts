import { createClient, inject } from "@compeer-ai/framework";
import * as v from "valibot";
import { libsqlAdminContextSchema } from "@/schemas/libsqlAdminContextSchema";

export const libsqlAdminClient = inject({ context: libsqlAdminContextSchema })(
  function ({ context }) {
    const url = context.get("libsqlAdminUrl");
    if (!url) {
      return undefined;
    }
    return createClient({ baseUrl: new URL(url) })(function ({ request }) {
      return {
        createNamespace: function (name: string) {
          return request.post({
            path: `v1/namespaces/${encodeURIComponent(name)}/create`,
            input: v.object({ dump_url: v.optional(v.string()) }),
          });
        },
        deleteNamespace: function (name: string) {
          return request.delete({
            path: `v1/namespaces/${encodeURIComponent(name)}`,
            input: null,
          });
        },
      };
    });
  },
);
