import { children } from "solid-js";
import type { Props } from "./types";

function Small(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div {...props} class={`compeer-padded-small ${props.class ?? ""}`.trim()} data-compeer-component="Padded.Small">
      {resolved()}
    </div>
  );
}

function Medium(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div {...props} class={`compeer-padded-medium ${props.class ?? ""}`.trim()} data-compeer-component="Padded.Medium">
      {resolved()}
    </div>
  );
}

function Large(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div {...props} class={`compeer-padded-large ${props.class ?? ""}`.trim()} data-compeer-component="Padded.Large">
      {resolved()}
    </div>
  );
}

export const Padded = { Small, Medium, Large };
