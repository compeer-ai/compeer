import { Heading, Spaced } from "@compeer-ai/ui";
import { DocsLayout } from "~/components/DocsLayout";
import { BlueprintLogo } from "~/components/ProductLogo";
import { documentation } from "virtual:documentation";

export default function BlueprintDocs() {
  const overview = documentation.find(function (page) {
    return page.section === "blueprint" && page.slug === "overview";
  });
  return (
    <DocsLayout section="blueprint">
      <Spaced.VerticalMedium>
        <Heading.Large class="font-bold"><BlueprintLogo /></Heading.Large>
        <article class="markdown" innerHTML={overview?.html ?? ""} />
      </Spaced.VerticalMedium>
    </DocsLayout>
  );
}
