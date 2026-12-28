import { Box, Heading, Spaced } from "@compeer-ai/ui";
import { DocsLayout } from "~/layouts/DocsLayout";
import { BlueprintLogo } from "~/components/BlueprintLogo";
import { documentation } from "virtual:documentation";

export default function BlueprintDocs() {
  const overview = documentation.find(function (page) {
    return page.section === "blueprint" && page.slug === "overview";
  });
  return (
    <DocsLayout section="blueprint" headings={[{ id: "page-overview", text: "Overview", depth: 1 }, ...(overview?.headings ?? [])]}>
      <Spaced.VerticalMedium>
        <Box class="relative">
          <Heading.Large id="page-overview" class="sr-only">Blueprint</Heading.Large>
          <BlueprintLogo />
        </Box>
        <article class="markdown" innerHTML={overview?.html ?? ""} />
      </Spaced.VerticalMedium>
    </DocsLayout>
  );
}
