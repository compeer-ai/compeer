import type { JSX } from "@solidjs/web";

export type Props<T extends HTMLElement = HTMLDivElement> =
  JSX.HTMLAttributes<T>;
