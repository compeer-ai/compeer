import { Heading, Spaced } from "@compeer-ai/ui";
import { DocsLayout } from "~/components/DocsLayout";
import { TopologyLogo } from "~/components/ProductLogo";
import { documentation } from "virtual:documentation";

export default function TopologyDocs() {
  const overview = documentation.find(function (page) {
    return page.section === "topology" && page.slug === "overview";
  });
  return (
    <DocsLayout section="topology" headings={[{ id: "page-overview", text: "Overview", depth: 1 }, ...(overview?.headings ?? [])]}>
      <Spaced.VerticalMedium>
        <Heading.Large id="page-overview" class="font-bold"><TopologyLogo /></Heading.Large>
        <article class="markdown" innerHTML={overview?.html ?? ""} />
      </Spaced.VerticalMedium>
    </DocsLayout>
  );
}
