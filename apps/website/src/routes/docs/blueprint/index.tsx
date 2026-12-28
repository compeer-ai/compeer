import { Heading, Spaced } from "@compeer-ai/ui";
import { DocsLayout } from "~/components/DocsLayout";
import { BlueprintLogo } from "~/components/ProductLogo";
import { documentation } from "virtual:documentation";

export default function BlueprintDocs() {
  const overview = documentation.find(function (page) {
    return page.section === "blueprint" && page.slug === "overview";
  });
  return (
    <DocsLayout section="blueprint" headings={[{ id: "page-overview", text: "Overview", depth: 1 }, ...(overview?.headings ?? [])]}>
      <Spaced.VerticalMedium>
        <Heading.Large id="page-overview" class="font-bold"><BlueprintLogo /></Heading.Large>
        <article class="markdown" innerHTML={overview?.html ?? ""} />
      </Spaced.VerticalMedium>
    </DocsLayout>
  );
}
