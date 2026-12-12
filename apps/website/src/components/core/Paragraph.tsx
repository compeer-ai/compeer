import { children } from "solid-js";
import type { Props } from "./types";

function Small(props: Props<HTMLParagraphElement>) {
  const resolved = children(() => props.children);
  return (
    <p
      {...props}
      class={`compeer-paragraph-small ${props.class ?? ""}`}
      data-compeer-component="Paragraph.Small"
    >
      {resolved()}
    </p>
  );
}

function Medium(props: Props<HTMLParagraphElement>) {
  const resolved = children(() => props.children);
  return (
    <p
      {...props}
      class={`compeer-paragraph-medium ${props.class ?? ""}`}
      data-compeer-component="Paragraph.Medium"
    >
      {resolved()}
    </p>
  );
}

function Large(props: Props<HTMLParagraphElement>) {
  const resolved = children(() => props.children);
  return (
    <p
      {...props}
      class={`compeer-paragraph-large ${props.class ?? ""}`}
      data-compeer-component="Paragraph.Large"
    >
      {resolved()}
    </p>
  );
}

export const Paragraph = { Small, Medium, Large };
