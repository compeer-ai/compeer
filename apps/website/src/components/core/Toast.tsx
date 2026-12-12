import { createContext, createSignal, onCleanup, splitProps, useContext } from "solid-js";
import type { JSX } from "solid-js";
import type { Props } from "./types";

interface ToastContext<T extends Record<string, unknown>> {
  send: (content: T) => void;
}

interface ContainerProps extends Omit<Props<HTMLDivElement>, "children"> {
  duration?: number;
  onEnter?: (toast: Record<string, unknown>) => void | Promise<void>;
  onExit?: (toast: Record<string, unknown>) => void | Promise<void>;
  children: (state: {
    readonly toast: Record<string, unknown> | null;
  }) => JSX.Element;
}

const Context = createContext<ToastContext<Record<string, unknown>>>();

function Container(props: ContainerProps) {
  const [local, rest] = splitProps(props, ["children", "class", "duration", "onEnter", "onExit"]);
  const [toast, setToast] = createSignal<Record<string, unknown> | null>(null);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let generation = 0;
  function send(content: Record<string, unknown>) {
    const current = ++generation;
    clearTimeout(timer);
    setToast(content);
    queueMicrotask(() => {
      if (generation !== current) return;
      Promise.resolve().then(() => {
        if (generation === current) return local.onEnter?.(content);
      }).catch((error) => {
        console.error("Toast onEnter failed", error);
      });
    });
    timer = setTimeout(async () => {
      try {
        await local.onExit?.(content);
      } catch (error) {
        console.error("Toast onExit failed", error);
      } finally {
        if (generation === current) setToast(null);
      }
    }, local.duration ?? 3000);
  }
  onCleanup(() => {
    generation++;
    clearTimeout(timer);
  });
  const state = {
    get toast() {
      return toast();
    },
  };

  return (
    <Context.Provider value={{ send }}>
      <div
        {...rest}
        class={`compeer-toast-container ${local.class ?? ""}`.trim()}
        data-compeer-component="Toast.Container"
      >
        {local.children(state)}
      </div>
    </Context.Provider>
  );
}

export function useToast() {
  const context = useContext(Context);
  if (!context) {
    throw new Error("useToast must be used inside Toast.Container");
  }
  return context;
}

export const Toast = { Container };
