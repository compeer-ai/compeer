import { children } from "solid-js";
import type { Props } from "./types";

export function Box(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-box ${props.class ?? ""}`.trim()}
      data-compeer-component="Box"
    >
      {resolved()}
    </div>
  );
}
