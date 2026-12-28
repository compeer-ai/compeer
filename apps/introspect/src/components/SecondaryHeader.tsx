import { Heading } from "@compeer-ai/ui";
import type { JSX } from "@solidjs/web";

export function SecondaryHeader(props: { children: JSX.Element }) {
  return (
    <div class="bg-dots border-b border-gray-300/20 px-7 py-5 text-white">
      <Heading.Large>{props.children}</Heading.Large>
    </div>
  );
}
