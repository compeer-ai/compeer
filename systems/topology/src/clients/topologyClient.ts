import { createClient } from "@compeer-ai/core/client";
import { topologySchema } from "@/schemas/topologySchema";

export function createTopologyClient(baseUrl: URL) {
  return createClient({ baseUrl })(function ({ request }) {
    return {
      readTopology: request.get({
        path: "_topology",
        input: null,
        output: topologySchema,
      }),
    };
  });
}
