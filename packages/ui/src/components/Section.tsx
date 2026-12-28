import { children } from "solid-js";
import type { Props } from "../types";

export function Section(props: Props<HTMLElement>) {
  const resolved = children(() => props.children);
  return <section {...props} class={["compeer-section", props.class]} data-compeer-component="Section">{resolved()}</section>;
}
