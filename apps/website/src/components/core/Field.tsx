import type { JSX } from "solid-js";
import type { Props } from "./types";

function Container(props: Props<HTMLFieldSetElement> & JSX.IntrinsicElements["fieldset"]) {
  return (
    <fieldset
      {...props}
      class={`compeer-field-container ${props.class ?? ""}`.trim()}
      data-compeer-component="Field.Container"
    >
      {props.children}
    </fieldset>
  );
}

function Label(props: Props<HTMLLabelElement> & JSX.IntrinsicElements["label"]) {
  return (
    <label
      {...props}
      class={`compeer-field-label ${props.class ?? ""}`.trim()}
      data-compeer-component="Field.Label"
      data-compeer-parent-component="Field"
    >
      {props.children}
    </label>
  );
}

function Select(props: Props<HTMLSelectElement> & JSX.IntrinsicElements["select"]) {
  return (
    <select
      {...props}
      class={`compeer-field-select ${props.class ?? ""}`.trim()}
      data-compeer-component="Field.Select"
      data-compeer-parent-component="Field"
    >
      {props.children}
    </select>
  );
}

function Input(props: Props<HTMLInputElement> & JSX.IntrinsicElements["input"]) {
  return (
    <input
      {...props}
      class={`compeer-field-input ${props.class ?? ""}`.trim()}
      data-compeer-component="Field.Input"
      data-compeer-parent-component="Field"
    />
  );
}

export const Field = { Container, Label, Select, Input };
