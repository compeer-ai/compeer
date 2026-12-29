import { announcePages } from "prerender-crawler/announce";
import type { StartMiddleware } from "@solidjs/vite-plugin";
import { createAPIHandler } from "filesystem-routing/api";
import routes from "virtual:file-routes";
import { getDocumentation } from "~/server/documentation";
import { documentation } from "~/server/documentationData";

const apiHandler = createAPIHandler(routes);

const middleware: StartMiddleware = async function (event, next) {
  const response = await apiHandler(event, next);
  if (event.request.headers.has("x-prerender")) {
    const entries = await getDocumentation();
    announcePages(event.request, response.headers, documentation.readPathsByEntries(entries));
  }
  return response;
};

export default middleware;
