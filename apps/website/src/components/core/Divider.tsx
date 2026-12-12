import type { Props } from "./types";

export function Divider(props: Props) {
  return (
    <div
      {...props}
      class={`compeer-divider ${props.class ?? ""}`.trim()}
      data-compeer-component="Divider"
    >
      {props.children}
    </div>
  );
}
