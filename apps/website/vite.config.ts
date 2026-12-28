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
const LLMS_TXT_VIRTUAL_ID = "virtual:llms-txt";
const RESOLVED_LLMS_TXT_VIRTUAL_ID = `\0${LLMS_TXT_VIRTUAL_ID}`;
const LLMS_TXT_HEADERS: Record<string, string> = {
  "Content-Type": "text/markdown; charset=utf-8",
  "Cache-Control": "public, max-age=31536000, immutable",
  "CDN-Cache-Control": "public, max-age=31536000",
  "Cloudflare-CDN-Cache-Control": "public, max-age=31536000",
};

type DocumentationEntry = {
  page: DocumentationPage;
  markdown: string;
};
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

async function readDocumentation(): Promise<DocumentationEntry[]> {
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
        return {
          path,
          entry: {
            page: { section, category: contentDirectory.category, name, description, slug, html, headings },
            markdown: parsed.content.trim(),
          },
        };
      }));
    });
  }));
  const entries: DocumentationEntry[] = [];
  for (const { path, entry } of groups.flat()) {
    const isDuplicate = entries.some(function (existing) {
      return existing.page.section === entry.page.section && existing.page.slug === entry.page.slug;
    });
    if (isDuplicate) {
      throw new Error(`${path}: invalid or duplicate documentation slug "${entry.page.slug}"`);
    }
    entries.push(entry);
  }
  return entries;
}

function formatSectionTitle(section: DocsSection): string {
  return section.charAt(0).toUpperCase() + section.slice(1);
}

function formatLlmsTxt(entry: DocumentationEntry): string {
  const { page, markdown } = entry;
  const sectionTitle = formatSectionTitle(page.section);
  const isOverview = page.category === "documentation" && page.slug === "overview";
  const title = isOverview ? sectionTitle : `${sectionTitle} - ${page.name}`;
  const blocks = [`# ${title}`, `> ${page.description}`];
  if (markdown.length > 0) {
    blocks.push(markdown);
  }
  return `${blocks.join("\n\n")}\n`;
}

function buildLlmsTxtMap(entries: DocumentationEntry[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const entry of entries) {
    const content = formatLlmsTxt(entry);
    const { page } = entry;
    map[`/docs/${page.section}/${page.slug}/llms.txt`] = content;
    if (page.category === "documentation" && page.slug === "overview") {
      map[`/docs/${page.section}/llms.txt`] = content;
    }
  }
  return map;
}

function documentationPlugin(llmsTxtPaths: Set<string>) {
  return {
    name: "documentation",
    resolveId(id: string) {
      if (id === VIRTUAL_ID) {
        return RESOLVED_VIRTUAL_ID;
      }
      if (id === LLMS_TXT_VIRTUAL_ID) {
        return RESOLVED_LLMS_TXT_VIRTUAL_ID;
      }
    },
    async load(id: string) {
      if (id === RESOLVED_VIRTUAL_ID) {
        const entries = await readDocumentation();
        const pages = entries.map(function (entry) { return entry.page; });
        return `export const documentation = ${JSON.stringify(pages)};`;
      }
      if (id === RESOLVED_LLMS_TXT_VIRTUAL_ID) {
        const llmsTxt = buildLlmsTxtMap(await readDocumentation());
        return [
          `export const llmsTxt = ${JSON.stringify(llmsTxt)};`,
          `export const llmsTxtHeaders = ${JSON.stringify(LLMS_TXT_HEADERS)};`,
        ].join("\n");
      }
    },
    configureServer(server: import("vite").ViteDevServer) {
      server.watcher.add(CONTENT_DIRECTORIES.map(function (directory) { return directory.path; }));
      function invalidateModule(moduleGraph: { getModuleById: (id: string) => import("vite").ModuleNode | undefined; invalidateModule: (mod: import("vite").ModuleNode) => void }, id: string) {
        const module = moduleGraph.getModuleById(id);
        if (module) {
          moduleGraph.invalidateModule(module);
        }
      }
      function reloadDocumentation(path: string) {
        const isContentFile = CONTENT_DIRECTORIES.some(function (directory) {
          return path.startsWith(`${directory.path}/`);
        });
        if (path.endsWith(".md") && isContentFile) {
          invalidateModule(server.moduleGraph, RESOLVED_VIRTUAL_ID);
          invalidateModule(server.moduleGraph, RESOLVED_LLMS_TXT_VIRTUAL_ID);
          if (server.environments.ssr) {
            invalidateModule(server.environments.ssr.moduleGraph, RESOLVED_VIRTUAL_ID);
            invalidateModule(server.environments.ssr.moduleGraph, RESOLVED_LLMS_TXT_VIRTUAL_ID);
          }
          server.ws.send({ type: "full-reload" });
        }
      }
      server.watcher.on("add", reloadDocumentation);
      server.watcher.on("change", reloadDocumentation);
      server.watcher.on("unlink", reloadDocumentation);
    },
    configurePreviewServer(server: import("vite").PreviewServer) {
      server.middlewares.use(function (req, res, next) {
        if ((req.method === "GET" || req.method === "HEAD") && req.url) {
          const pathname = new URL(req.url, "http://localhost").pathname;
          if (llmsTxtPaths.has(pathname)) {
            for (const [name, value] of Object.entries(LLMS_TXT_HEADERS)) {
              res.setHeader(name, value);
            }
          }
        }
        next();
      });
    },
  };
}

export default defineConfig(async function () {
  const documentation = await readDocumentation();
  const llmsTxtPaths = Object.keys(buildLlmsTxtMap(documentation));
  return {
    resolve: { alias: { "~": fileURLToPath(new URL("./src", import.meta.url)) } },
    plugins: [
      documentationPlugin(new Set(llmsTxtPaths)),
      solid({ start: { middleware: "./src/middleware.ts" }, ssr: false, serverFunctions: true, extensions: [".jsx", ".tsx"] }),
      fileRoutes(),
      tailwindcss(),
      prerender({
        mode: "static",
        integrations: [serverFunctions()],
        failOnError: true,
        pages: [
          "/",
          "/legal",
          ...SECTIONS.map(function (section) { return `/docs/${section}`; }),
          ...documentation.map(function (entry) {
            return `/docs/${entry.page.section}/${entry.page.slug}`;
          }),
          ...llmsTxtPaths,
        ],
      }),
    ],
  };
});
