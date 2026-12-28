import { Article, Box, Heading, Spaced } from "@compeer-ai/ui";
import { DocsLayout } from "~/layouts/DocsLayout";
import { TopologyLogo } from "~/components/TopologyLogo";
import { documentation } from "virtual:documentation";

export default function TopologyDocs() {
  const overview = documentation.find(function (page) {
    return page.section === "topology" && page.slug === "overview";
  });
  const headings = [{ id: "page-overview", text: "Overview" }, ...(overview?.headings ?? [])];
  const html = overview?.html ?? "";
  return (
    <DocsLayout section="topology" headings={headings}>
      <Spaced.VerticalMedium>
        <Box class="relative">
          <Heading.Large id="page-overview" class="sr-only">Topology</Heading.Large>
          <TopologyLogo />
        </Box>
        <Article class="markdown" innerHTML={html} />
      </Spaced.VerticalMedium>
    </DocsLayout>
  );
}
