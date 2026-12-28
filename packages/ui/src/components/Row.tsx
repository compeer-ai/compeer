import type { Props } from "../types";

export function Row(props: Props) {
  return <div {...props} class={["compeer-row", props.class]} data-compeer-component="Row">{props.children}</div>;
}
