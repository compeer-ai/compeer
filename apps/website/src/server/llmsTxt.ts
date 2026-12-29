import { LLMS_TXT_HEADERS } from "~/models/LlmsTxt";
import { getDocumentation } from "./documentation";
import { findDocumentationEntry, formatLlmsTxt } from "./documentationData";

export async function createLlmsTxtResponse(section: string, slug: string | undefined, head: boolean): Promise<Response> {
  const entries = await getDocumentation();
  const entry = findDocumentationEntry(entries, section, slug);
  if (!entry) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(head ? null : formatLlmsTxt(entry), {
    status: 200,
    headers: LLMS_TXT_HEADERS,
  });
}
