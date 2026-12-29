import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import * as v from "valibot";
import type { DocumentationEntry } from "~/models/DocumentationEntry";
import type { DocumentationHeading } from "~/models/DocumentationHeading";
import type { DocsSection } from "~/models/DocsSection";

const CONTENT_DIRECTORIES = [
  { category: "documentation" as const, path: fileURLToPath(new URL("../../docs", import.meta.url)) },
  { category: "guides" as const, path: fileURLToPath(new URL("../../guides", import.meta.url)) },
];
const SECTIONS: DocsSection[] = ["foundation", "topology", "blueprint"];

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

async function readAll(): Promise<DocumentationEntry[]> {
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

function findDocumentationEntry(entries: DocumentationEntry[], section: string, slug?: string): DocumentationEntry | undefined {
  if (slug === undefined) {
    return entries.find(function (entry) {
      return entry.page.category === "documentation" && entry.page.section === section && entry.page.slug === "overview";
    });
  }
  return entries.find(function (entry) {
    return entry.page.section === section && entry.page.slug === slug;
  });
}

function readPathsByEntries(entries: DocumentationEntry[]): string[] {
  const paths = new Set<string>();
  for (const entry of entries) {
    const { page } = entry;
    paths.add(`/docs/${page.section}/${page.slug}`);
    paths.add(`/docs/${page.section}/${page.slug}/llms.txt`);
    if (page.category === "documentation" && page.slug === "overview") {
      paths.add(`/docs/${page.section}/llms.txt`);
    }
  }
  return [...paths];
}

export const documentationMetadata = {
  readAll,
  findDocumentationEntry,
  formatLlmsTxt,
  readPathsByEntries,
};
