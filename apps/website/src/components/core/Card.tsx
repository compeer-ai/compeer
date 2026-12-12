import { children } from "solid-js";
import { Data } from "./Data";
import type { Props } from "./types";

function Container(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-card-container ${props.class ?? ""}`.trim()}
      data-compeer-component="Card.Container"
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
      class={`compeer-card-header ${props.class ?? ""}`.trim()}
      data-compeer-component="Card.Header"
      data-compeer-parent-component="Card"
    >
      {resolved()}
    </div>
  );
}

function Body(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-card-body ${props.class ?? ""}`.trim()}
      data-compeer-component="Card.Body"
      data-compeer-parent-component="Card"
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
      class={`compeer-card-footer ${props.class ?? ""}`.trim()}
      data-compeer-component="Card.Footer"
      data-compeer-parent-component="Card"
    >
      {resolved()}
    </div>
  );
}
export const Card = { Container, Body, Header, Footer, Data };
