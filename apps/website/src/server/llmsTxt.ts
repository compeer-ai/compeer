import { LLMS_TXT_HEADERS } from "~/models/LlmsTxt";
import { getDocumentation } from "./documentation";
import { documentation } from "./documentationData";

async function create(section: string, head: boolean, slug?: string): Promise<Response> {
  const entries = await getDocumentation();
  const entry = documentation.findDocumentationEntry(entries, section, slug);
  if (!entry) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(head ? null : documentation.formatLlmsTxt(entry), {
    status: 200,
    headers: LLMS_TXT_HEADERS,
  });
}

export const llmsTxt = { create };
