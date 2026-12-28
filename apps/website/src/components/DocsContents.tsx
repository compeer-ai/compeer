import { Aside, Spaced, Text } from "@compeer-ai/ui";
import { createEffect, createSignal, For, onSettled, Show } from "solid-js";
import type { DocumentationHeading } from "~/models/DocumentationHeading";

export function DocsContents(props: { headings: DocumentationHeading[] }) {
  const [active, setActive] = createSignal("");

  function updateActive() {
    const headings = props.headings;
    let current = headings[0]?.id ?? "";
    for (const heading of headings) {
      const element = document.getElementById(heading.id);
      if (element && element.getBoundingClientRect().top <= 120) {
        current = heading.id;
      }
    }
    if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      current = headings[headings.length - 1]?.id ?? "";
    }
    setActive(current);
  }

  createEffect(function () { return props.headings; }, function () {
    const frame = requestAnimationFrame(updateActive);
    return function () { cancelAnimationFrame(frame); };
  });

  onSettled(function () {
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive);
    return function () {
      window.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  });

  function renderHeading(heading: DocumentationHeading) {
    return (
      <a href={`#${heading.id}`} class={["block text-gray-400 hover:text-white", { "text-white": active() === heading.id }]} aria-current={active() === heading.id ? "location" : "false"}>
        <Text.Small>{heading.text}</Text.Small>
      </a>
    );
  }

  return (
    <Show when={props.headings.length > 0}>
      <Aside.Container aria-label="On this page" class="hidden w-56 shrink-0 border-l border-gray-300/20 px-5 py-7 lg:block">
        <nav aria-label="On this page" class="sticky top-7 max-h-[calc(100dvh-3.5rem)] overflow-y-auto">
          <Spaced.VerticalMedium>
            <Text.Small class="font-semibold text-white">On this page</Text.Small>
            <Spaced.VerticalSmall>
              <For each={props.headings}>{renderHeading}</For>
            </Spaced.VerticalSmall>
          </Spaced.VerticalMedium>
        </nav>
      </Aside.Container>
    </Show>
  );
}
