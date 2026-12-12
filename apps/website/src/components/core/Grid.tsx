import { Data } from "./Data";
import type { Props } from "./types";

function Small(props: Props) {
  return (
    <div
      {...props}
      class={`compeer-grid-small ${props.class ?? ""}`.trim()}
      data-compeer-component="Grid.Small"
    >
      {props.children}
    </div>
  );
}

function Medium(props: Props) {
  return (
    <div
      {...props}
      class={`compeer-grid-medium ${props.class ?? ""}`.trim()}
      data-compeer-component="Grid.Medium"
    >
      {props.children}
    </div>
  );
}

function Large(props: Props) {
  return (
    <div
      {...props}
      class={`compeer-grid-large ${props.class ?? ""}`.trim()}
      data-compeer-component="Grid.Large"
    >
      {props.children}
    </div>
  );
}

export const Grid = { Small, Medium, Large, Data };
