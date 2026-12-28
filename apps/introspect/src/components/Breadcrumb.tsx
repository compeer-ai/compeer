import { Box, Spaced, Text } from "@compeer-ai/ui";
import { ChevronRight } from "@lucide/solid";
import { For, Show, type Accessor } from "solid-js";

interface Props {
  links: { label: string; href: string }[];
  active: string;
}

export function Breadcrumb(props: Props) {
  function renderLink(link: Accessor<Props["links"][number]>, index: number) {
    return (
      <Spaced.HorizontalSmall class="items-center">
        <Show when={index > 0}>
          <ChevronRight size={14} aria-hidden="true" />
        </Show>
        <a
          href={link().href}
          class={["hover:text-white", { "text-white": link().href === props.active }]}
          aria-current={link().href === props.active ? "page" : undefined}
        >
          <Text.Small>{link().label}</Text.Small>
        </a>
      </Spaced.HorizontalSmall>
    );
  }

  return (
    <Show when={props.links.length > 0}>
      <Box class="border-b border-gray-300/20 px-7 py-3">
        <nav aria-label="Breadcrumb">
          <Spaced.HorizontalMedium class="items-center">
            <For each={props.links} keyed={false}>{renderLink}</For>
          </Spaced.HorizontalMedium>
        </nav>
      </Box>
    </Show>
  );
}
