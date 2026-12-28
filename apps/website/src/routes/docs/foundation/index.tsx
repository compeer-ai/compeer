import { Heading, Spaced } from "@compeer-ai/ui";
import { DocsLayout } from "~/components/DocsLayout";
import { FoundationLogo } from "~/components/ProductLogo";
import { documentation } from "virtual:documentation";

export default function FoundationDocs() {
  const overview = documentation.find(function (page) {
    return page.section === "foundation" && page.slug === "overview";
  });
  return (
    <DocsLayout section="foundation" headings={[{ id: "page-overview", text: "Overview", depth: 1 }, ...(overview?.headings ?? [])]}>
      <Spaced.VerticalMedium>
        <Heading.Large id="page-overview" class="font-bold"><FoundationLogo /></Heading.Large>
        <article class="markdown" innerHTML={overview?.html ?? ""} />
      </Spaced.VerticalMedium>
    </DocsLayout>
  );
}
