import {
  createContext,
  createSignal,
  onCleanup,
  splitProps,
  useContext,
} from "solid-js";
import type { JSX } from "solid-js";
import type { Props } from "../types";

interface ToastContext<T extends Record<string, unknown>> {
  send: (content: T) => void;
}

interface ContainerProps<T extends Record<string, unknown>> extends Omit<
  Props<HTMLDivElement>,
  "children"
> {
  duration?: number;
  onEnter?: (toast: T) => void | Promise<void>;
  onExit?: (toast: T) => void | Promise<void>;
  children: (state: { readonly toast: T | null }) => JSX.Element;
}

const Context = createContext<ToastContext<Record<string, unknown>>>();

function Container<T extends Record<string, unknown>>(
  props: ContainerProps<T>,
) {
  const [local, rest] = splitProps(props, [
    "children",
    "class",
    "duration",
    "onEnter",
    "onExit",
  ]);
  const [toast, setToast] = createSignal<T | null>(null);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let generation = 0;
  function send(content: T) {
    const current = ++generation;
    clearTimeout(timer);
    setToast(() => content);
    queueMicrotask(() => {
      if (generation !== current) return;
      Promise.resolve()
        .then(() => {
          if (generation === current) return local.onEnter?.(content);
        })
        .catch((error) => {
          console.error("Toast onEnter failed", error);
        });
    });
    timer = setTimeout(async () => {
      try {
        await local.onExit?.(content);
      } catch (error) {
        console.error("Toast onExit failed", error);
      } finally {
        if (generation === current) {
          setToast(null);
        }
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
    <Context.Provider value={{ send: (content) => send(content as T) }}>
      <div
        {...rest}
        class={`compeer-toast-container ${local.class ?? ""}`}
        data-compeer-component="Toast.Container"
      >
        {local.children(state)}
      </div>
    </Context.Provider>
  );
}

export function useToast<T extends Record<string, unknown>>() {
  const context = useContext(Context);
  if (!context) {
    throw new Error("useToast must be used inside Toast.Container");
  }
  return context as ToastContext<T>;
}

export const Toast = { Container };
