import { HttpStatusCode } from "@solidjs/start";
import { useParams } from "@solidjs/router";
import { Show, type Accessor } from "solid-js";
import { DocsLayout } from "~/layouts/DocsLayout";
import type { DocumentationPage as Page } from "~/models/DocumentationPage";
import { documentation } from "virtual:documentation";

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
      fallback={
        <>
          <HttpStatusCode code={404} />
          <main class="p-7">Documentation page not found.</main>
        </>
      }
    >
      {renderPage}
    </Show>
  );
}
