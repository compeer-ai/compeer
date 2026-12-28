import { Article, Box, Heading, Spaced } from "@compeer-ai/ui";
import { DocsLayout } from "~/layouts/DocsLayout";
import { FoundationLogo } from "~/components/FoundationLogo";
import { documentation } from "virtual:documentation";

export default function FoundationDocs() {
  const overview = documentation.find(function (page) {
    return page.section === "foundation" && page.slug === "overview";
  });
  const headings = [{ id: "page-overview", text: "Overview" }, ...(overview?.headings ?? [])];
  const html = overview?.html ?? "";
  return (
    <DocsLayout section="foundation" headings={headings}>
      <Spaced.VerticalMedium>
        <Box class="relative">
          <Heading.Large id="page-overview" class="sr-only">Foundation</Heading.Large>
          <FoundationLogo />
        </Box>
        <Article class="markdown" innerHTML={html} />
      </Spaced.VerticalMedium>
    </DocsLayout>
  );
}
