import { createSignal, onCleanup } from "solid-js";

export interface ToggleLifecycle {
  onEnter?: () => void | Promise<void>;
  onExit?: () => void | Promise<void>;
}

export function useToggle(lifecycle: ToggleLifecycle, defaultOpen = false) {
  const [opened, setOpened] = createSignal(defaultOpen);
  let desiredOpen = defaultOpen;
  let generation = 0;

  onCleanup(() => { generation++; });

  function onClick() {
    const current = ++generation;
    desiredOpen = !desiredOpen;

    if (desiredOpen) {
      setOpened(true);
      queueMicrotask(() => {
        if (current !== generation) return;
        Promise.resolve().then(() => {
          if (current === generation) return lifecycle.onEnter?.();
        }).catch((error) => {
          console.error("onEnter failed", error);
        });
      });
      return;
    }

    if (!lifecycle.onExit) {
      setOpened(false);
      return;
    }

    Promise.resolve().then(() => {
      if (current === generation) return lifecycle.onExit?.();
    }).catch((error) => {
      console.error("onExit failed", error);
    }).finally(() => {
      if (current === generation) setOpened(false);
    });
  }

  return { opened, onClick };
}
