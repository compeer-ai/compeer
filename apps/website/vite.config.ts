import { defineConfig } from "vite";
import { nitro } from "nitro/vite";
import { solidStart } from "@solidjs/start/config";
import tailwindcss from "@tailwindcss/vite";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import type { DocumentationHeading } from "./src/models/DocumentationHeading";
import type { DocumentationPage } from "./src/models/DocumentationPage";
import type { DocsSection } from "./src/models/DocsSection";

const contentDirectories = [
  { category: "documentation" as const, path: fileURLToPath(new URL("./docs", import.meta.url)) },
  { category: "guides" as const, path: fileURLToPath(new URL("./guides", import.meta.url)) },
];
const sections: DocsSection[] = ["foundation", "topology", "blueprint"];
const virtualId = "virtual:documentation";
const resolvedVirtualId = `\0${virtualId}`;

function readDocumentation(): DocumentationPage[] {
  const pages: DocumentationPage[] = [];
  for (const contentDirectory of contentDirectories) {
    for (const section of sections) {
      const directory = join(contentDirectory.path, section);
      for (const file of readdirSync(directory).sort()) {
        if (!file.endsWith(".md")) {
          continue;
        }
        const path = join(directory, file);
        const parsed = matter(readFileSync(path, "utf8"));
        const { name, description } = parsed.data;
        if (typeof name !== "string" || !name.trim() || typeof description !== "string" || !description.trim()) {
          throw new Error(`${path}: name and description must be non-empty strings`);
        }
        const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
        if (!slug || pages.some(function (page) { return page.section === section && page.slug === slug; })) {
          throw new Error(`${path}: invalid or duplicate documentation slug "${slug}"`);
        }
        const headings: DocumentationHeading[] = [];
        const usedIds = new Set<string>(["page-overview"]);
        const renderer = new marked.Renderer();
        renderer.heading = function (token) {
          const text = this.parser.parseInline(token.tokens, this.parser.textRenderer).replace(/<[^>]*>/g, "");
          const base = text.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/[\s-]+/g, "-") || "section";
          let id = base;
          let suffix = 2;
          while (usedIds.has(id)) {
            id = `${base}-${suffix++}`;
          }
          usedIds.add(id);
          headings.push({ id, text, depth: token.depth });
          return `<h${token.depth} id="${id}">${this.parser.parseInline(token.tokens)}</h${token.depth}>\n`;
        };
        const html = marked.parse(parsed.content, { async: false, renderer });
        pages.push({ section, category: contentDirectory.category, name: name.trim(), description: description.trim(), slug, html, headings });
      }
    }
  }
  return pages;
}

function documentationPlugin() {
  return {
    name: "documentation",
    resolveId(id: string) {
      if (id === virtualId) {
        return resolvedVirtualId;
      }
    },
    load(id: string) {
      if (id === resolvedVirtualId) {
        return `export const documentation = ${JSON.stringify(readDocumentation())};`;
      }
    },
    configureServer(server: import("vite").ViteDevServer) {
      server.watcher.add(contentDirectories.map(function (directory) { return directory.path; }));
      function reloadDocumentation(path: string) {
        if (path.endsWith(".md") && contentDirectories.some(function (directory) { return path.startsWith(`${directory.path}/`); })) {
          const module = server.moduleGraph.getModuleById(resolvedVirtualId);
          if (module) {
            server.moduleGraph.invalidateModule(module);
          }
          server.ws.send({ type: "full-reload" });
        }
      }
      server.watcher.on("add", reloadDocumentation);
      server.watcher.on("change", reloadDocumentation);
      server.watcher.on("unlink", reloadDocumentation);
    },
  };
}

export default defineConfig({
  plugins: [
    documentationPlugin(),
    solidStart(),
    tailwindcss(),
    nitro({
      prerender: {
        routes: [
          ...sections.map(function (section) { return `/docs/${section}`; }),
          ...readDocumentation().map(function (page) {
            return `/docs/${page.section}/${page.slug}`;
          }),
        ],
      },
    })
  ]
});
