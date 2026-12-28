import { createEffect, createSignal, onSettled } from "solid-js";
import type NumberFlow from "number-flow";

export function IncrementingNumber(props: { value: number }) {
  let container!: HTMLSpanElement;
  const [flow, setFlow] = createSignal<NumberFlow>();
  let disposed = false;

  async function load() {
    await import("number-flow");
    if (disposed) { return; }

    const element = document.createElement("number-flow");
    container.appendChild(element);
    element.update(Math.max(props.value - 3, 0));
    setFlow(element);
  }

  createEffect(function () {
    return { element: flow(), value: props.value };
  }, function (current) {
    if (!current.element) { return; }
    const element = current.element;
    const frame = requestAnimationFrame(function () { element.update(current.value); });
    return function () { cancelAnimationFrame(frame); };
  });

  onSettled(function () {
    void load();
    return function () { disposed = true; };
  });

  return <span ref={container} />;
}
