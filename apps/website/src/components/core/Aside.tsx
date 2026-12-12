import { children } from "solid-js";
import type { Props } from "./types";

function Container(props: Props<HTMLElement>) {
  const resolved = children(() => props.children);
  return (
    <aside
      {...props}
      class={`compeer-aside-container ${props.class ?? ""}`.trim()}
      data-compeer-component="Aside.Container"
      data-compeer-parent-component="Aside"
    >
      {resolved()}
    </aside>
  );
}

function Top(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-aside-top ${props.class ?? ""}`.trim()}
      data-compeer-component="Aside.Top"
      data-compeer-parent-component="Aside"
    >
      {resolved()}
    </div>
  );
}

function Bottom(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-aside-bottom ${props.class ?? ""}`.trim()}
      data-compeer-component="Aside.Bottom"
      data-compeer-parent-component="Aside"
    >
      {resolved()}
    </div>
  );
}

export const Aside = { Container, Top, Bottom };
