import { Article, Box, Heading, Spaced } from "@compeer-ai/ui";
import { createMemo, Loading } from "solid-js";
import { DocsLayout } from "~/layouts/DocsLayout";
import { TopologyLogo } from "~/components/TopologyLogo";
import { queryDocumentation } from "~/server/documentation";

function TopologyOverview() {
  const documentation = createMemo(function () { return queryDocumentation(); });
  const overview = createMemo(function () {
    const entry = documentation().find(function (item) {
      return item.page.section === "topology" && item.page.slug === "overview";
    });
    return entry?.page;
  });
  const headings = createMemo(function () {
    return [{ id: "page-overview", text: "Overview" }, ...(overview()?.headings ?? [])];
  });
  const html = createMemo(function () { return overview()?.html ?? ""; });
  return (
    <DocsLayout section="topology" headings={headings()}>
      <Spaced.VerticalMedium>
        <Box class="relative">
          <Heading.Large id="page-overview" class="sr-only">Topology</Heading.Large>
          <TopologyLogo />
        </Box>
        <Article class="markdown" innerHTML={html()} />
      </Spaced.VerticalMedium>
    </DocsLayout>
  );
}

export default function TopologyDocs() {
  return (
    <Loading fallback={<main class="p-7">Loading documentation...</main>}>
      <TopologyOverview />
    </Loading>
  );
}
