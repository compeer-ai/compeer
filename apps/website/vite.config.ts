import { defineConfig } from "vite";
import solid from "@solidjs/vite-plugin";
import { fileRoutes } from "filesystem-routing/vite";
import { prerender } from "prerender-crawler/vite";
import { serverFunctions } from "@solidjs/prerender/integration";
import tailwindcss from "@tailwindcss/vite";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import * as v from "valibot";
import type { DocumentationHeading } from "./src/models/DocumentationHeading";
import type { DocumentationPage } from "./src/models/DocumentationPage";
import type { DocsSection } from "./src/models/DocsSection";

const CONTENT_DIRECTORIES = [
  { category: "documentation" as const, path: fileURLToPath(new URL("./docs", import.meta.url)) },
  { category: "guides" as const, path: fileURLToPath(new URL("./guides", import.meta.url)) },
];
const SECTIONS: DocsSection[] = ["foundation", "topology", "blueprint"];
const VIRTUAL_ID = "virtual:documentation";
const RESOLVED_VIRTUAL_ID = `\0${VIRTUAL_ID}`;
const FRONTMATTER_SCHEMA = v.pipe(
  v.object({
    name: v.pipe(v.string(), v.trim(), v.minLength(1)),
    description: v.pipe(v.string(), v.trim(), v.minLength(1)),
  }),
  v.transform(function (frontmatter) {
    return {
      ...frontmatter,
      slug: frontmatter.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""),
    };
  }),
  v.check(function (frontmatter) {
    return frontmatter.slug.length > 0;
  }, "Name must produce a non-empty slug"),
);

async function readDocumentation(): Promise<DocumentationPage[]> {
  const groups = await Promise.all(CONTENT_DIRECTORIES.flatMap(function (contentDirectory) {
    return SECTIONS.map(async function (section) {
      const directory = join(contentDirectory.path, section);
      const files = (await readdir(directory)).filter(function (file) {
        return file.endsWith(".md");
      }).sort();
      return Promise.all(files.map(async function (file) {
        const path = join(directory, file);
        const parsed = matter(await readFile(path, "utf8"));
        const result = v.safeParse(FRONTMATTER_SCHEMA, parsed.data);
        if (!result.success) {
          throw new Error(`${path}: ${result.issues.map(function (issue) { return issue.message; }).join(", ")}`);
        }
        const { name, description, slug } = result.output;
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
          headings.push({ id, text });
          return `<h${token.depth} id="${id}">${this.parser.parseInline(token.tokens)}</h${token.depth}>\n`;
        };
        const html = marked.parse(parsed.content, { async: false, renderer });
        return { path, page: { section, category: contentDirectory.category, name, description, slug, html, headings } };
      }));
    });
  }));
  const pages: DocumentationPage[] = [];
  for (const { path, page } of groups.flat()) {
    const isDuplicate = pages.some(function (existing) {
      return existing.section === page.section && existing.slug === page.slug;
    });
    if (isDuplicate) {
      throw new Error(`${path}: invalid or duplicate documentation slug "${page.slug}"`);
    }
    pages.push(page);
  }
  return pages;
}

function documentationPlugin() {
  return {
    name: "documentation",
    resolveId(id: string) {
      if (id === VIRTUAL_ID) {
        return RESOLVED_VIRTUAL_ID;
      }
    },
    async load(id: string) {
      if (id === RESOLVED_VIRTUAL_ID) {
        return `export const documentation = ${JSON.stringify(await readDocumentation())};`;
      }
    },
    configureServer(server: import("vite").ViteDevServer) {
      server.watcher.add(CONTENT_DIRECTORIES.map(function (directory) { return directory.path; }));
      function reloadDocumentation(path: string) {
        const isContentFile = CONTENT_DIRECTORIES.some(function (directory) {
          return path.startsWith(`${directory.path}/`);
        });
        if (path.endsWith(".md") && isContentFile) {
          const module = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_ID);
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

export default defineConfig(async function () {
  const documentation = await readDocumentation();
  return {
    resolve: { alias: { "~": fileURLToPath(new URL("./src", import.meta.url)) } },
    plugins: [
      documentationPlugin(),
      solid({ start: true, ssr: false, serverFunctions: true, extensions: [".jsx", ".tsx"] }),
      fileRoutes(),
      tailwindcss(),
      prerender({
        mode: "static",
        integrations: [serverFunctions()],
        failOnError: true,
        pages: [
          "/",
          ...SECTIONS.map(function (section) { return `/docs/${section}`; }),
          ...documentation.map(function (page) {
            return `/docs/${page.section}/${page.slug}`;
          }),
        ],
      }),
    ],
  };
});
