import { Aside, Box, Container, Spaced, Text } from "@compeer-ai/ui";
import { A, useLocation } from "@solidjs/router";
import { For, type JSX } from "solid-js";
import type { DocumentationPage, DocsSection } from "~/docs/types";
import { documentation } from "virtual:documentation";
import { Footer } from "./Footer";
import { Navigation } from "./Navigation";

export function DocsLayout(props: {
  section: DocsSection;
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
          <nav aria-label="Documentation sections">
            <Spaced.VerticalLarge>
              <Spaced.VerticalSmall>
                <Text.Small class="font-semibold text-white">Documentation</Text.Small>
                <Box class="flex flex-col gap-1">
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
                </Box>
              </Spaced.VerticalSmall>
              <Spaced.VerticalSmall>
                <Text.Small class="font-semibold text-white">Guides</Text.Small>
                <Box class="flex flex-col gap-1">
                  <For each={pages("guides")}>{renderPage}</For>
                </Box>
              </Spaced.VerticalSmall>
            </Spaced.VerticalLarge>
          </nav>
        </Aside.Container>
        <main class="min-w-0 flex-1 p-7">{props.children}</main>
      </Container.Large>
      <Footer />
    </Box>
  );
}
