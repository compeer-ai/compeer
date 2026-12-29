import type { APIEvent } from "filesystem-routing/api";
import { createLlmsTxtResponse } from "~/server/llmsTxt";

export function GET(event: APIEvent) {
  return createLlmsTxtResponse(
    event.params?.section ?? "",
    undefined,
    event.request.method === "HEAD",
  );
}
