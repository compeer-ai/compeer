export type DocsSection = "foundation" | "topology" | "blueprint";

export type DocumentationPage = {
  section: DocsSection;
  category: "documentation" | "guides";
  name: string;
  description: string;
  slug: string;
  html: string;
};
