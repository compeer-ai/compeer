import { LLMS_TXT_HEADERS } from "~/models/LlmsTxt";
import { queryDocumentation } from "./documentation";
import { documentationMetadata } from "./documentationMetadata";

async function create(section: string, head: boolean, slug?: string): Promise<Response> {
  const entries = await queryDocumentation();
  const entry = documentationMetadata.findDocumentationEntry(entries, section, slug);
  if (!entry) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(head ? null : documentationMetadata.formatLlmsTxt(entry), {
    status: 200,
    headers: LLMS_TXT_HEADERS,
  });
}

export const llmsTxt = { create };
