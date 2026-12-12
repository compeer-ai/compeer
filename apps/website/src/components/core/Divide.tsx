import { children } from "solid-js";
import type { Props } from "./types";

function Horizontal(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-divide-horizontal ${props.class ?? ""}`.trim()}
      data-compeer-component="Divide.Horizontal"
    >
      {resolved()}
    </div>
  );
}

function Vertical(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-divide-vertical ${props.class ?? ""}`.trim()}
      data-compeer-component="Divide.Vertical"
    >
      {resolved()}
    </div>
  );
}

export const Divide = { Horizontal, Vertical };
