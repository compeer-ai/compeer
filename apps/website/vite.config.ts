import { defineConfig } from "vite";
import solid from "@solidjs/vite-plugin";
import { fileRoutes } from "filesystem-routing/vite";
import { prerender } from "prerender-crawler/vite";
import { serverFunctions } from "@solidjs/prerender/integration";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import { LLMS_TXT_HEADERS, isLlmsTxtPath } from "./src/models/LlmsTxt.ts";
import type { DocsSection } from "./src/models/DocsSection";

const SECTIONS: DocsSection[] = ["foundation", "topology", "blueprint"];

export default defineConfig(function () {
  return {
    resolve: { alias: { "~": fileURLToPath(new URL("./src", import.meta.url)) } },
    plugins: [
      {
        name: "llms-txt-preview-headers",
        configurePreviewServer(server: import("vite").PreviewServer) {
          server.middlewares.use(function (req, res, next) {
            if ((req.method === "GET" || req.method === "HEAD") && req.url) {
              const { pathname } = new URL(req.url, "http://localhost");
              if (isLlmsTxtPath(pathname)) {
                for (const [name, value] of Object.entries(LLMS_TXT_HEADERS)) {
                  res.setHeader(name, value);
                }
              }
            }
            next();
          });
        },
      },
      solid({
        start: { middleware: "./src/middleware.ts", renderMode: "async" },
        ssr: true,
        serverFunctions: true,
        extensions: [".jsx", ".tsx"],
      }),
      fileRoutes({ httpMethods: true }),
      tailwindcss(),
      prerender({
        mode: "static",
        integrations: [serverFunctions()],
        failOnError: true,
        pages: [
          "/",
          "/legal",
          ...SECTIONS.map(function (section) { return `/docs/${section}`; }),
        ],
      }),
    ],
  };
});
