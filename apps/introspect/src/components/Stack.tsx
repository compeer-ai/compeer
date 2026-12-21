import { Stack as CompeerStack } from "@compeer-ai/ui";
import { For, type Accessor, type JSX } from "solid-js";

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
