import { createIntrospectServer } from "@/server";
import type { IntrospectionStorage } from "@/models/introspectionStorage";

export default {
  fetch: function (request: Request, env: { INTROSPECTIONS: IntrospectionStorage }) {
    return createIntrospectServer(env.INTROSPECTIONS).fetch(request);
  },
};
