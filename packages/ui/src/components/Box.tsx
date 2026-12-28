import { children, omit } from "solid-js";
import type { Props } from "../types";

export function Box(props: Props) {
  const rest = omit(props, "children", "class");
  const resolved = children(function () { return props.children; });
  return <div {...rest} class={["compeer-box", props.class]} data-compeer-component="Box">{resolved()}</div>;
}
