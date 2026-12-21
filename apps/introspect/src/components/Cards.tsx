import { Box } from "@compeer-ai/ui";
import { For, type Accessor, type JSX } from "solid-js";

export function Cards<T>(props: {
  data: readonly T[];
  children: (item: T, index: Accessor<number>) => JSX.Element;
  class?: string;
}) {
  return (
    <Box class={`grid grid-cols-1 gap-3 ${props.class ?? ""}`}>
      <For each={props.data}>{props.children}</For>
    </Box>
  );
}
