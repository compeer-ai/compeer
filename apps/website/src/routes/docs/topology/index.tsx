import { Box, Heading, Spaced } from "@compeer-ai/ui";
import { DocsLayout } from "~/layouts/DocsLayout";
import { TopologyLogo } from "~/components/TopologyLogo";
import { documentation } from "virtual:documentation";

export default function TopologyDocs() {
  const overview = documentation.find(function (page) {
    return page.section === "topology" && page.slug === "overview";
  });
  return (
    <DocsLayout section="topology" headings={[{ id: "page-overview", text: "Overview", depth: 1 }, ...(overview?.headings ?? [])]}>
      <Spaced.VerticalMedium>
        <Box class="relative">
          <Heading.Large id="page-overview" class="sr-only">Topology</Heading.Large>
          <TopologyLogo />
        </Box>
        <article class="markdown" innerHTML={overview?.html ?? ""} />
      </Spaced.VerticalMedium>
    </DocsLayout>
  );
}
