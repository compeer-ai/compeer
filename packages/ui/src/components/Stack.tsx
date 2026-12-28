import { children } from "solid-js";
import { Data } from "./Data";
import type { Props } from "../types";

function Container(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-stack-container ${props.class ?? ""}`}
      data-compeer-component="Stack.Container"
    >
      {resolved()}
    </div>
  );
}

function Header(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-stack-header ${props.class ?? ""}`}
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
      class={`compeer-stack-footer ${props.class ?? ""}`}
      data-compeer-component="Stack.Footer"
      data-compeer-parent-component="Stack"
    >
      {resolved()}
    </div>
  );
}

export const Stack = { Container, Header, Footer, Data };
