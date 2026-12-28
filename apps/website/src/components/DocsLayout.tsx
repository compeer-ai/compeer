import { Aside, Box, Collapsible, Container, Spaced, Text } from "@compeer-ai/ui";
import { A, useLocation } from "@solidjs/router";
import { ChevronDown } from "lucide-solid";
import { For, Show, type JSX } from "solid-js";
import type { DocumentationHeading, DocumentationPage, DocsSection } from "~/docs/types";
import { documentation } from "virtual:documentation";
import { Footer } from "./Footer";
import { DocsContents } from "./DocsContents";
import { Navigation } from "./Navigation";

function SidebarGroup(props: { title: string; children: JSX.Element }) {
  function renderGroup(state: { readonly opened: boolean; onClick: () => void }) {
    return (
      <>
        <button type="button" onClick={state.onClick} aria-expanded={state.opened} class="flex w-full cursor-pointer items-center justify-between gap-2">
          <Text.Small class="font-semibold text-white">{props.title}</Text.Small>
          <ChevronDown
            size={16}
            class="transition-all group-hover:opacity-100 group-focus-within:opacity-100"
            classList={{ "opacity-0": state.opened, "rotate-180": state.opened }}
          />
        </button>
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

export function DocsLayout(props: {
  section: DocsSection;
  headings?: DocumentationHeading[];
  children: JSX.Element;
}) {
  const location = useLocation();
  function pages(category: DocumentationPage["category"]) {
    return documentation.filter(function (page) {
      return page.section === props.section && page.category === category && (category !== "documentation" || page.slug !== "overview");
    });
  }

  function renderPage(page: DocumentationPage) {
    const href = `/docs/${page.section}/${page.slug}`;
    return (
      <A
        href={href}
        end
        title={page.description}
        class="rounded-md px-3 py-2 text-gray-400 hover:text-white"
        classList={{ "bg-gray-300/10 text-white": location.pathname.replace(/\/$/, "") === href }}
        aria-current={location.pathname.replace(/\/$/, "") === href ? "page" : undefined}
      >
        {page.name}
      </A>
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
                  <A
                    href={`/docs/${props.section}`}
                    end
                    class="rounded-md px-3 py-2 text-gray-400 hover:text-white"
                    classList={{ "bg-gray-300/10 text-white": location.pathname.replace(/\/$/, "") === `/docs/${props.section}` || location.pathname.replace(/\/$/, "") === `/docs/${props.section}/overview` }}
                    aria-current={location.pathname.replace(/\/$/, "") === `/docs/${props.section}` || location.pathname.replace(/\/$/, "") === `/docs/${props.section}/overview` ? "page" : undefined}
                  >
                    Overview
                  </A>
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
