import { children } from "solid-js";
import type { Props } from "./types";

function All(props: Props<HTMLDivElement>) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-border-all ${props.class ?? ""}`.trim()}
      data-compeer-component="Border.All"
    >
      {resolved()}
    </div>
  );
}

function Horizontal(props: Props<HTMLDivElement>) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-border-horizontal ${props.class ?? ""}`.trim()}
      data-compeer-component="Border.Horizontal"
    >
      {resolved()}
    </div>
  );
}

function Vertical(props: Props<HTMLDivElement>) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-border-vertical ${props.class ?? ""}`.trim()}
      data-compeer-component="Border.Vertical"
    >
      {resolved()}
    </div>
  );
}

function Bottom(props: Props<HTMLDivElement>) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-border-bottom ${props.class ?? ""}`.trim()}
      data-compeer-component="Border.Bottom"
    >
      {resolved()}
    </div>
  );
}

function Top(props: Props<HTMLDivElement>) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-border-top ${props.class ?? ""}`.trim()}
      data-compeer-component="Border.Top"
    >
      {resolved()}
    </div>
  );
}

function Left(props: Props<HTMLDivElement>) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-border-left ${props.class ?? ""}`.trim()}
      data-compeer-component="Border.Left"
    >
      {resolved()}
    </div>
  );
}

function Right(props: Props<HTMLDivElement>) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-border-right ${props.class ?? ""}`.trim()}
      data-compeer-component="Border.Right"
    >
      {resolved()}
    </div>
  );
}

export const Border = { All, Horizontal, Vertical, Bottom, Top, Left, Right };
