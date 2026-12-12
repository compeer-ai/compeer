import { children } from "solid-js";
import type { Props } from "./types";

function HorizontalSmall(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-spaced-horizontal-small ${props.class ?? ""}`.trim()}
      data-compeer-component="Spaced.HorizontalSmall"
    >
      {resolved()}
    </div>
  );
}

function HorizontalMedium(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-spaced-horizontal-medium ${props.class ?? ""}`.trim()}
      data-compeer-component="Spaced.HorizontalMedium"
    >
      {resolved()}
    </div>
  );
}

function HorizontalLarge(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-spaced-horizontal-large ${props.class ?? ""}`.trim()}
      data-compeer-component="Spaced.HorizontalLarge"
    >
      {resolved()}
    </div>
  );
}

function VerticalSmall(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-spaced-vertical-small ${props.class ?? ""}`.trim()}
      data-compeer-component="Spaced.VerticalSmall"
    >
      {resolved()}
    </div>
  );
}

function VerticalMedium(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-spaced-vertical-medium ${props.class ?? ""}`.trim()}
      data-compeer-component="Spaced.VerticalMedium"
    >
      {resolved()}
    </div>
  );
}

function VerticalLarge(props: Props) {
  const resolved = children(() => props.children);
  return (
    <div
      {...props}
      class={`compeer-spaced-vertical-large ${props.class ?? ""}`.trim()}
      data-compeer-component="Spaced.VerticalLarge"
    >
      {resolved()}
    </div>
  );
}

export const Spaced = {
  HorizontalSmall,
  HorizontalMedium,
  HorizontalLarge,
  VerticalSmall,
  VerticalMedium,
  VerticalLarge,
};
