import type { JSX } from "solid-js";

export type Props<T extends HTMLElement = HTMLDivElement> =
  JSX.HTMLAttributes<T>;
