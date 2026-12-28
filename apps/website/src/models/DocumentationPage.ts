import type { DocumentationHeading } from "./DocumentationHeading";
import type { DocsSection } from "./DocsSection";

export type DocumentationPage = {
  section: DocsSection;
  category: "documentation" | "guides";
  name: string;
  description: string;
  slug: string;
  html: string;
  headings: DocumentationHeading[];
};
