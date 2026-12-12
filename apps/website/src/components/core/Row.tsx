import type { Props } from "./types";

export function Row(props: Props) {
  return (
    <div
      {...props}
      class={`compeer-row ${props.class ?? ""}`.trim()}
      data-compeer-component="Row"
    >
      {props.children}
    </div>
  );
}
