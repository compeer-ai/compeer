import { children } from "solid-js";
import type { Props } from "./types";

function Small(props: Props<HTMLHeadingElement>) {
  const resolved = children(() => props.children);
  return (
    <h3
      {...props}
      class={`compeer-heading-small ${props.class ?? ""}`}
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
      class={`compeer-heading-medium ${props.class ?? ""}`}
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
      class={`compeer-heading-large ${props.class ?? ""}`}
      data-compeer-component="Heading.Large"
    >
      {resolved()}
    </h1>
  );
}

export const Heading = { Small, Medium, Large };
