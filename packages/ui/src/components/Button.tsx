import { splitProps } from "solid-js";
import { Dynamic } from "solid-js/web";
import type { Component, JSX } from "solid-js";

function Tight(props: (JSX.ButtonHTMLAttributes<HTMLButtonElement> | JSX.AnchorHTMLAttributes<HTMLAnchorElement>) & { as?: Component<any> }) {
  const [local, rest] = splitProps(props, ["as", "class", "children"]);
  return (
    <Dynamic
      component={local.as ?? "button"}
      {...rest}
      class={`compeer-button-tight ${local.class ?? ""}`}
      data-compeer-component="Button.Tight"
    >
      {local.children}
    </Dynamic>
  );
}

function Wide(props: JSX.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      class={`compeer-button-wide ${props.class ?? ""}`}
      data-compeer-component="Button.Wide"
    >
      {props.children}
    </button>
  );
}

export const Button = { Tight, Wide };
