import { children } from "solid-js";
import type { Props } from "./types";

function Small(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-gap-small ${props.class ?? ""}`.trim()}
      data-compeer-component="Gap.Small"
    >
      {resolved()}
    </div>
  );
}

function Medium(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-gap-medium ${props.class ?? ""}`.trim()}
      data-compeer-component="Gap.Medium"
    >
      {resolved()}
    </div>
  );
}

function Large(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-gap-large ${props.class ?? ""}`.trim()}
      data-compeer-component="Gap.Large"
    >
      {resolved()}
    </div>
  );
}

export const Gap = { Small, Medium, Large };
