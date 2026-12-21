import { createEffect, createSignal, onCleanup, onMount } from "solid-js";
import type NumberFlow from "number-flow";

export function IncrementingNumber(props: { value: number }) {
  let container!: HTMLSpanElement;
  const [flow, setFlow] = createSignal<NumberFlow>();
  let disposed = false;

  onMount(async () => {
    await import("number-flow");
    if (disposed) return;

    const element = document.createElement("number-flow");
    container.appendChild(element);
    element.update(Math.max(props.value - 3, 0));
    setFlow(element);
  });

  createEffect(() => {
    const element = flow();
    const value = props.value;
    if (!element) return;

    const frame = requestAnimationFrame(() => element.update(value));
    onCleanup(() => cancelAnimationFrame(frame));
  });

  onCleanup(() => {
    disposed = true;
  });

  return <span ref={container} />;
}
