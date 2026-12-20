import { children, splitProps } from "solid-js";
import type { Props } from "../types";

export function Box(props: Props) {
  const [local, rest] = splitProps(props, ["children", "class", "classList"]);
  const resolved = children(() => local.children);
  return <div {...rest} class={`compeer-box ${local.class ?? ""}`.trim()} classList={local.classList} data-compeer-component="Box">{resolved()}</div>;
}
