import type { JSX } from "solid-js";

function Tight(props: JSX.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      class={`compeer-button-tight ${props.class ?? ""}`.trim()}
      data-compeer-component="Button.Tight"
    >
      {props.children}
    </button>
  );
}

function Wide(props: JSX.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      class={`compeer-button-wide ${props.class ?? ""}`.trim()}
      data-compeer-component="Button.Wide"
    >
      {props.children}
    </button>
  );
}

export const Button = { Tight, Wide };
