import { omit } from "solid-js";
import { dynamic } from "@solidjs/web";
import type { Component } from "solid-js";
import type { JSX } from "@solidjs/web";

function Tight(props: (JSX.ButtonHTMLAttributes<HTMLButtonElement> | JSX.AnchorHTMLAttributes<HTMLAnchorElement>) & { as?: Component<any> | "a" }) {
  const rest = omit(props, "as", "class", "children");
  const Dynamic = dynamic(function () { return props.as ?? "button"; });
  return (
    <Dynamic
      {...rest}
      class={["compeer-button-tight", props.class]}
      data-compeer-component="Button.Tight"
    >
      {props.children}
    </Dynamic>
  );
}

function Wide(props: JSX.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      class={["compeer-button-wide", props.class]}
      data-compeer-component="Button.Wide"
    >
      {props.children}
    </button>
  );
}

export const Button = { Tight, Wide };
