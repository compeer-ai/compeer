import { Article, Box, Heading, Spaced } from "@compeer-ai/ui";
import { createMemo, Loading } from "solid-js";
import { DocsLayout } from "~/layouts/DocsLayout";
import { BlueprintLogo } from "~/components/BlueprintLogo";
import { queryDocumentation } from "~/server/documentation";

function BlueprintOverview() {
  const documentation = createMemo(function () { return queryDocumentation(); });
  const overview = createMemo(function () {
    const entry = documentation().find(function (item) {
      return item.page.section === "blueprint" && item.page.slug === "overview";
    });
    return entry?.page;
  });
  const headings = createMemo(function () {
    return [{ id: "page-overview", text: "Overview" }, ...(overview()?.headings ?? [])];
  });
  const html = createMemo(function () { return overview()?.html ?? ""; });
  return (
    <DocsLayout section="blueprint" headings={headings()}>
      <Spaced.VerticalMedium>
        <Box class="relative">
          <Heading.Large id="page-overview" class="sr-only">Blueprint</Heading.Large>
          <BlueprintLogo />
        </Box>
        <Article class="markdown" innerHTML={html()} />
      </Spaced.VerticalMedium>
    </DocsLayout>
  );
}

export default function BlueprintDocs() {
  return (
    <Loading fallback={<main class="p-7">Loading documentation...</main>}>
      <BlueprintOverview />
    </Loading>
  );
}
