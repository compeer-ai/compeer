import { httpStatus } from "@solidjs/web";
import { useParams } from "@solidjs/router";
import { createMemo, Loading, Show, type Accessor } from "solid-js";
import { DocsLayout } from "~/layouts/DocsLayout";
import type { DocumentationPage as Page } from "~/models/DocumentationPage";
import { queryDocumentation } from "~/server/documentation";

function NotFound() {
  httpStatus(404);
  return <main class="p-7">Documentation page not found.</main>;
}

function DocumentationContent() {
  const params = useParams();
  const documentation = createMemo(function () { return queryDocumentation(); });
  const page = createMemo(function () {
    const entry = documentation().find(function (item) {
      return item.page.section === params.section && item.page.slug === params.slug;
    });
    return entry?.page;
  });

  function renderPage(doc: Accessor<Page>) {
    return (
      <DocsLayout section={doc().section} headings={doc().headings}>
        <article class="markdown" innerHTML={doc().html} />
      </DocsLayout>
    );
  }

  return (
    <Show
      when={page()}
      fallback={<NotFound />}
    >
      {renderPage}
    </Show>
  );
}

export default function DocumentationPage() {
  return (
    <Loading fallback={<main class="p-7">Loading documentation...</main>}>
      <DocumentationContent />
    </Loading>
  );
}
