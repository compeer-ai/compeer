import { children } from "solid-js";
import type { Props } from "./types";

function Base(props: Props<HTMLSpanElement>) {
  const resolved = children(() => props.children);
  return <span {...props} class={`compeer-text-base ${props.class ?? ""}`.trim()} data-compeer-component="Text.Base">{resolved()}</span>;
}

function Small(props: Props<HTMLSpanElement>) {
  const resolved = children(() => props.children);
  return <span {...props} class={`compeer-text-small ${props.class ?? ""}`.trim()} data-compeer-component="Text.Small">{resolved()}</span>;
}

function Medium(props: Props<HTMLSpanElement>) {
  const resolved = children(() => props.children);
  return <span {...props} class={`compeer-text-medium ${props.class ?? ""}`.trim()} data-compeer-component="Text.Medium">{resolved()}</span>;
}

function Large(props: Props<HTMLSpanElement>) {
  const resolved = children(() => props.children);
  return <span {...props} class={`compeer-text-large ${props.class ?? ""}`.trim()} data-compeer-component="Text.Large">{resolved()}</span>;
}

export const Text = { Base, Small, Medium, Large };
