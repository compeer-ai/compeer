import { children } from "solid-js";
import type { Props } from "./types";

function Base(props: Props<HTMLHeadingElement>) {
  const resolved = children(() => props.children);
  return (
    <h1 {...props} class={`compeer-heading-base ${props.class ?? ""}`.trim()} data-compeer-component="Heading.Base">
      {resolved()}
    </h1>
  );
}

function Small(props: Props<HTMLHeadingElement>) {
  const resolved = children(() => props.children);
  return (
    <h3
      {...props}
      class={`compeer-heading-small ${props.class ?? ""}`.trim()}
      data-compeer-component="Heading.Small"
    >
      {resolved()}
    </h3>
  );
}

function Medium(props: Props<HTMLHeadingElement>) {
  const resolved = children(() => props.children);
  return (
    <h2
      {...props}
      class={`compeer-heading-medium ${props.class ?? ""}`.trim()}
      data-compeer-component="Heading.Medium"
    >
      {resolved()}
    </h2>
  );
}

function Large(props: Props<HTMLHeadingElement>) {
  const resolved = children(() => props.children);
  return (
    <h1
      {...props}
      class={`compeer-heading-large ${props.class ?? ""}`.trim()}
      data-compeer-component="Heading.Large"
    >
      {resolved()}
    </h1>
  );
}

export const Heading = { Base, Small, Medium, Large };
