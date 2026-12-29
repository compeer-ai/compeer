import { Aside, Box, Button, Collapsible, Container, Spaced, Text } from "@compeer-ai/ui";
import { useLocation } from "@solidjs/router";
import { ChevronDown } from "@lucide/solid";
import { createMemo, For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { DocumentationHeading } from "~/models/DocumentationHeading";
import type { DocumentationPage } from "~/models/DocumentationPage";
import type { DocsSection } from "~/models/DocsSection";
import { queryDocumentation } from "~/server/documentation";
import { Footer } from "~/components/Footer";
import { DocsContents } from "~/components/DocsContents";
import { Navigation } from "~/components/Navigation";

function SidebarGroup(props: { title: string; children: JSX.Element }) {
  function renderGroup(state: { readonly opened: boolean; onClick: () => void }) {
    return (
      <>
        <Button.Wide type="button" onClick={state.onClick} aria-expanded={state.opened ? "true" : "false"} class="flex w-full cursor-pointer items-center justify-between gap-2">
          <Text.Small class="font-semibold text-white">{props.title}</Text.Small>
          <Text.Base class={["inline-flex transition-all group-hover:opacity-100 group-focus-within:opacity-100", { "opacity-0 rotate-180": state.opened }]}>
            <ChevronDown size={16} />
          </Text.Base>
        </Button.Wide>
        <Show when={state.opened}>
          <Box class="mt-2 flex flex-col gap-1">
            {props.children}
          </Box>
        </Show>
      </>
    );
  }

  return (
    <Collapsible.Container>
      <Collapsible.Trigger class="group" defaultOpen>
        {renderGroup}
      </Collapsible.Trigger>
    </Collapsible.Container>
  );
}

interface Props {
  section: DocsSection;
  headings?: DocumentationHeading[];
  children: JSX.Element;
}

export function DocsLayout(props: Props) {
  const location = useLocation();
  const documentation = createMemo(function () { return queryDocumentation(); });
  const isOverviewActive = createMemo(function () {
    const pathname = location.pathname.replace(/\/$/, "");
    return pathname === `/docs/${props.section}` || pathname === `/docs/${props.section}/overview`;
  });
  function pages(category: DocumentationPage["category"]) {
    return documentation()
      .filter(function (entry) {
        const page = entry.page;
        const isNotDocumentationOverview = category !== "documentation" || page.slug !== "overview";
        return page.section === props.section && page.category === category && isNotDocumentationOverview;
      })
      .map(function (entry) { return entry.page; });
  }

  function renderPage(page: DocumentationPage) {
    const href = `/docs/${page.section}/${page.slug}`;
    const isActive = createMemo(function () {
      return location.pathname.replace(/\/$/, "") === href;
    });
    return (
      <a
        href={href}
        title={page.description}
        class={["rounded-md px-3 py-2 text-gray-400 hover:text-white", { "bg-gray-300/10 text-white": isActive() }]}
        aria-current={isActive() && "page"}
      >
        {page.name}
      </a>
    );
  }

  return (
    <Box class="flex min-h-dvh flex-col">
      <Navigation />
      <Container.Large class="flex flex-1 flex-col sm:flex-row">
        <Aside.Container
          aria-label="Documentation navigation"
          class="border-b border-gray-300/20 px-7 py-5 sm:w-56 sm:shrink-0 sm:border-r sm:border-b-0"
        >
          <nav aria-label="Documentation sections" class="sm:sticky sm:top-7 sm:max-h-[calc(100dvh-3.5rem)] sm:overflow-y-auto">
            <Spaced.VerticalLarge>
              <SidebarGroup title="Documentation">
                  <a
                    href={`/docs/${props.section}`}
                    class={["rounded-md px-3 py-2 text-gray-400 hover:text-white", { "bg-gray-300/10 text-white": isOverviewActive() }]}
                    aria-current={isOverviewActive() && "page"}
                  >
                    Overview
                  </a>
                <For each={pages("documentation")}>{renderPage}</For>
              </SidebarGroup>
              <SidebarGroup title="Guides">
                <For each={pages("guides")}>{renderPage}</For>
              </SidebarGroup>
            </Spaced.VerticalLarge>
          </nav>
        </Aside.Container>
        <main class="min-w-0 flex-1 p-7">{props.children}</main>
        <DocsContents headings={props.headings ?? []} />
      </Container.Large>
      <Footer />
    </Box>
  );
}
