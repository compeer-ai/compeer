import { server } from "@/server";
import type { IntrospectionStorage } from "@/models/introspectionStorage";

export default {
  fetch: function (request: Request, env: { INTROSPECTIONS: IntrospectionStorage }) {
    return server.fetchWithStorage(request, env.INTROSPECTIONS);
  },
};
