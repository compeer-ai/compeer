import { createResource, Suspense, JSX } from "solid-js";

export function Data<T>(props: {
  promise: () => Promise<T>;
  fallback: JSX.Element;
  children: (data: T) => JSX.Element;
}) {
  const [data] = createResource(() => props.promise());
  return (
    <Suspense fallback={props.fallback}>
      {(() => {
        const value = data();
        return data.state === "ready" ? props.children(value as T) : null;
      })()}
    </Suspense>
  );
}
