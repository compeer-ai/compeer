import type { Props } from "./types";

function Large(props: Props<HTMLElement>) {
  return <main {...props} class={`compeer-container-large ${props.class ?? ""}`.trim()} data-compeer-component="Container.Large">{props.children}</main>;
}

function Medium(props: Props<HTMLElement>) {
  return <main {...props} class={`compeer-container-medium ${props.class ?? ""}`.trim()} data-compeer-component="Container.Medium">{props.children}</main>;
}

function Small(props: Props<HTMLElement>) {
  return <main {...props} class={`compeer-container-small ${props.class ?? ""}`.trim()} data-compeer-component="Container.Small">{props.children}</main>;
}

export const Container = { Small, Medium, Large };
