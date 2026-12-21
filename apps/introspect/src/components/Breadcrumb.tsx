import { Box, Spaced, Text } from "@compeer-ai/ui";
import { A } from "@solidjs/router";
import { ChevronRight } from "lucide-solid";
import { For, Show } from "solid-js";

interface Props {
  links: { label: string; href: string }[];
  active: string;
}

export function Breadcrumb(props: Props) {
  return (
    <Show when={props.links.length > 0}>
      <Box class="border-b border-gray-300/20 px-7 py-3">
        <nav aria-label="Breadcrumb">
          <Spaced.HorizontalMedium class="items-center">
            <For each={props.links}>
              {(link, index) => (
                <Spaced.HorizontalSmall class="items-center">
                  <Show when={index() > 0}>
                    <ChevronRight size={14} aria-hidden="true" />
                  </Show>
                  <A
                    href={link.href}
                    class="hover:text-white"
                    classList={{ "text-white": link.href === props.active }}
                    aria-current={
                      link.href === props.active ? "page" : undefined
                    }
                  >
                    <Text.Small>{link.label}</Text.Small>
                  </A>
                </Spaced.HorizontalSmall>
              )}
            </For>
          </Spaced.HorizontalMedium>
        </nav>
      </Box>
    </Show>
  );
}
