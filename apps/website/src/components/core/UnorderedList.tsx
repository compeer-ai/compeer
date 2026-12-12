import type { Props } from "./types";

function Container(props: Props<HTMLUListElement>) {
  return (
    <ul {...props} class={`compeer-unordered-list-container ${props.class ?? ""}`.trim()} data-compeer-component="UnorderedList.Container">
      {props.children}
    </ul>
  );
}

function Item(props: Props<HTMLLIElement>) {
  return (
    <li
      {...props}
      class={`compeer-unordered-list-item ${props.class ?? ""}`.trim()}
      data-compeer-component="UnorderedList.Item"
      data-compeer-parent-component="UnorderedList"
    >
      {props.children}
    </li>
  );
}

export const UnorderedList = { Container, Item };
