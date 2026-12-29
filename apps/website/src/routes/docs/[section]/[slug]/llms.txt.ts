import type { APIEvent } from "filesystem-routing/api";
import { llmsTxt } from "~/server/llmsTxt";

export function GET(event: APIEvent) {
  return llmsTxt.create(
    event.params?.section ?? "",
    event.request.method === "HEAD",
    event.params?.slug ?? "",
  );
}
