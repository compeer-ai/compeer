import type { Props } from "./types";

function Container(props: Props) {
  return (
    <div
      {...props}
      class={`compeer-pagination-container ${props.class ?? ""}`.trim()}
      data-compeer-component="Pagination.Container"
    >
      {props.children}
    </div>
  );
}

function Next(props: Props) {
  return (
    <div
      {...props}
      class={`compeer-pagination-next ${props.class ?? ""}`.trim()}
      data-compeer-component="Pagination.Next"
      data-compeer-parent-component="Pagination"
    >
      {props.children}
    </div>
  );
}

function Progress(props: Props) {
  return (
    <div
      {...props}
      class={`compeer-pagination-progress ${props.class ?? ""}`.trim()}
      data-compeer-component="Pagination.Progress"
      data-compeer-parent-component="Pagination"
    >
      {props.children}
    </div>
  );
}

function Previous(props: Props) {
  return (
    <div
      {...props}
      class={`compeer-pagination-previous ${props.class ?? ""}`.trim()}
      data-compeer-component="Pagination.Previous"
      data-compeer-parent-component="Pagination"
    >
      {props.children}
    </div>
  );
}

export const Pagination = { Container, Next, Progress, Previous };
