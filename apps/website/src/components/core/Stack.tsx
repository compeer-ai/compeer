import { children } from "solid-js";
import { Data } from "./Data";
import type { Props } from "./types";

function Container(props: Props<HTMLElement>) {
  const resolved = children(() => props.children);
  return (
    <section {...props} class={`compeer-stack-container ${props.class ?? ""}`.trim()} data-compeer-component="Stack.Container">
      {resolved()}
    </section>
  );
}

function Header(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-stack-header ${props.class ?? ""}`.trim()}
      data-compeer-component="Stack.Header"
      data-compeer-parent-component="Stack"
    >
      {resolved()}
    </div>
  );
}

function Footer(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-stack-footer ${props.class ?? ""}`.trim()}
      data-compeer-component="Stack.Footer"
      data-compeer-parent-component="Stack"
    >
      {resolved()}
    </div>
  );
}

export const Stack = { Container, Header, Footer, Data };
