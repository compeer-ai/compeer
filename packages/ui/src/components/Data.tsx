import { createMemo, Loading } from "solid-js";
import type { JSX } from "@solidjs/web";

export function Data<T>(props: {
  promise: () => Promise<T>;
  fallback: JSX.Element;
  children: (data: T) => JSX.Element;
}) {
  const data = createMemo(function () { return props.promise(); });
  return (
    <Loading fallback={props.fallback}>
      {props.children(data())}
    </Loading>
  );
}
