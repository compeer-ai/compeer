import type { StartMiddleware } from "@solidjs/vite-plugin";
import { llmsTxt, llmsTxtHeaders } from "virtual:llms-txt";

const llmsTxtMiddleware: StartMiddleware = function (event, next) {
  const method = event.request.method;
  if (method !== "GET" && method !== "HEAD") {
    return next();
  }
  const pathname = new URL(event.request.url).pathname;
  if (!Object.hasOwn(llmsTxt, pathname)) {
    return next();
  }
  const body = method === "HEAD" ? null : llmsTxt[pathname];
  return new Response(body, {
    status: 200,
    headers: llmsTxtHeaders,
  });
};

export default llmsTxtMiddleware;
