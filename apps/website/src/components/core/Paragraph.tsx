import { children } from "solid-js";
import type { Props } from "./types";

function Base(props: Props<HTMLParagraphElement>) {
  const resolved = children(() => props.children);
  return (
    <p {...props} class={`compeer-paragraph-base ${props.class ?? ""}`.trim()} data-compeer-component="Paragraph.Base">
      {resolved()}
    </p>
  );
}

function Small(props: Props<HTMLParagraphElement>) {
  const resolved = children(() => props.children);
  return (
    <p
      {...props}
      class={`compeer-paragraph-small ${props.class ?? ""}`.trim()}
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
      class={`compeer-paragraph-medium ${props.class ?? ""}`.trim()}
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
      class={`compeer-paragraph-large ${props.class ?? ""}`.trim()}
      data-compeer-component="Paragraph.Large"
    >
      {resolved()}
    </p>
  );
}

export const Paragraph = { Base, Small, Medium, Large };
