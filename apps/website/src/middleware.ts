import { announcePages } from "prerender-crawler/announce";
import type { StartMiddleware } from "@solidjs/vite-plugin";
import { createAPIHandler } from "filesystem-routing/api";
import routes from "virtual:file-routes";
import { queryDocumentation } from "~/server/documentation";
import { documentationMetadata } from "~/server/documentationMetadata";

const apiHandler = createAPIHandler(routes);

const middleware: StartMiddleware = async function (event, next) {
  const response = await apiHandler(event, next);
  if (event.request.headers.has("x-prerender")) {
    const entries = await queryDocumentation();
    announcePages(event.request, response.headers, documentationMetadata.readPathsByEntries(entries));
  }
  return response;
};

export default middleware;
