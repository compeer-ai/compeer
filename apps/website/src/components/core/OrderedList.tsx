import type { JSX } from "solid-js";

function Container(props: JSX.IntrinsicElements["ol"]) {
  return (
    <ol
      {...props}
      data-compeer-component="OrderedList.Container"
      class={`compeer-ordered-list-container ${props.class ?? ""}`.trim()}
    >
      {props.children}
    </ol>
  );
}

function Item(props: JSX.IntrinsicElements["li"]) {
  return (
    <li
      {...props}
      class={`compeer-ordered-list-item ${props.class ?? ""}`.trim()}
      data-compeer-component="OrderedList.Item"
      data-compeer-parent-component="OrderedList"
    >
      {props.children}
    </li>
  );
}

export const OrderedList = { Container, Item };
