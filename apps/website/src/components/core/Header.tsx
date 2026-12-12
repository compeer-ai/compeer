import { children } from "solid-js";
import type { Props } from "./types";

function Container(props: Props<HTMLElement>) {
  const resolved = children(() => props.children);

  return (
    <header
      {...props}
      class={`compeer-header-container ${props.class ?? ""}`.trim()}
      data-compeer-component="Header.Container"
      data-compeer-parent-component="Header"
    >
      {resolved()}
    </header>
  );
}

function Left(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-header-left ${props.class ?? ""}`.trim()}
      data-compeer-component="Header.Left"
      data-compeer-parent-component="Header"
    >
      {resolved()}
    </div>
  );
}

function Right(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-header-right ${props.class ?? ""}`.trim()}
      data-compeer-component="Header.Right"
      data-compeer-parent-component="Header"
    >
      {resolved()}
    </div>
  );
}

export const Header = { Container, Left, Right };
