import { children } from "solid-js";
import type { Props } from "../types";

export function Article(props: Props<HTMLElement>) {
  const resolved = children(function () {
    return props.children;
  });
  return (
    <article
      {...props}
      class={["compeer-article", props.class]}
      data-compeer-component="Article"
    >
      {resolved()}
    </article>
  );
}
