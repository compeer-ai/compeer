import { Heading } from "@compeer-ai/ui";
import type { JSX } from "solid-js";

export function SecondardHeader(props: { children: JSX.Element }) {
  return (
    <div class="page-heading border-b border-gray-300/20 px-7 py-5 text-white">
      <Heading.Large>{props.children}</Heading.Large>
    </div>
  );
}
