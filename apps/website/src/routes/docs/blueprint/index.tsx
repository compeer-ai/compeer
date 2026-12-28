import { Article, Box, Heading, Spaced } from "@compeer-ai/ui";
import { DocsLayout } from "~/layouts/DocsLayout";
import { BlueprintLogo } from "~/components/BlueprintLogo";
import { documentation } from "virtual:documentation";

export default function BlueprintDocs() {
  const overview = documentation.find(function (page) {
    return page.section === "blueprint" && page.slug === "overview";
  });
  const headings = [{ id: "page-overview", text: "Overview" }, ...(overview?.headings ?? [])];
  const html = overview?.html ?? "";
  return (
    <DocsLayout section="blueprint" headings={headings}>
      <Spaced.VerticalMedium>
        <Box class="relative">
          <Heading.Large id="page-overview" class="sr-only">Blueprint</Heading.Large>
          <BlueprintLogo />
        </Box>
        <Article class="markdown" innerHTML={html} />
      </Spaced.VerticalMedium>
    </DocsLayout>
  );
}
