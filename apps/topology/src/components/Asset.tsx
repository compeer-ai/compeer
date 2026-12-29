import { Box, Card, Text } from "@compeer-ai/ui";
import { ArrowUpRight } from "@lucide/solid";
import { Show } from "solid-js";
import type { ListView } from "./ViewToggle";

interface Props {
  href: string;
  title: string;
  view: ListView;
}

function AssetContent(props: Omit<Props, "href" | "view">) {
  return (
    <Box class="flex items-center justify-between gap-3">
      <Text.Base>{props.title}</Text.Base>
      <Box class="opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all">
        <ArrowUpRight size={12} />
      </Box>
    </Box>
  );
}

export function Asset(props: Props) {
  return (
    <Show when={props.view === "cards"} fallback={
      <a href={props.href} class="block group">
        <Box class="py-3 px-5 cursor-pointer">
          <AssetContent title={props.title} />
        </Box>
      </a>
    }>
      <a href={props.href} class="block h-full group">
        <Card.Container class="h-full bg-gray-300/4 p-5">
          <AssetContent title={props.title} />
        </Card.Container>
      </a>
    </Show>
  );
}
