import { Stack as CompeerStack } from "@compeer-ai/ui";
import { For, type Accessor } from "solid-js";
import type { JSX } from "@solidjs/web";

export function Stack<T>(props: {
  data: readonly T[];
  children: (item: T, index: Accessor<number>) => JSX.Element;
  class?: string;
}) {
  return (
    <CompeerStack.Container
      class={`divide-y divide-gray-300/15 ${props.class ?? ""}`}
    >
      <For each={props.data}>{props.children}</For>
    </CompeerStack.Container>
  );
}
