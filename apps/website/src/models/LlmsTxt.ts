export const LLMS_TXT_HEADERS: Record<string, string> = {
  "Content-Type": "text/markdown; charset=utf-8",
  "Cache-Control": "public, max-age=31536000, immutable",
  "CDN-Cache-Control": "public, max-age=31536000",
  "Cloudflare-CDN-Cache-Control": "public, max-age=31536000",
};

const LLMS_TXT_PATH = /^\/docs\/[^/]+\/(?:[^/]+\/)?llms\.txt$/;

export function isLlmsTxtPath(pathname: string): boolean {
  return LLMS_TXT_PATH.test(pathname);
}
