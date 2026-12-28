import { httpStatus } from "@solidjs/web";
import { useParams } from "@solidjs/router";
import { Show, type Accessor } from "solid-js";
import { DocsLayout } from "~/layouts/DocsLayout";
import type { DocumentationPage as Page } from "~/models/DocumentationPage";
import { documentation } from "virtual:documentation";

function NotFound() {
  httpStatus(404);
  return <main class="p-7">Documentation page not found.</main>;
}

export default function DocumentationPage() {
  const params = useParams();
  function page() {
    return documentation.find(function (item) {
      return item.section === params.section && item.slug === params.slug;
    });
  }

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
