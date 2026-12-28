import {
  createContext,
  createSignal,
  onCleanup,
  omit,
  useContext,
} from "solid-js";
import type { JSX } from "@solidjs/web";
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
  const rest = omit(props, "children", "class", "duration", "onEnter", "onExit");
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
          if (generation === current) return props.onEnter?.(content);
        })
        .catch((error) => {
          console.error("Toast onEnter failed", error);
        });
    });
    timer = setTimeout(async () => {
      try {
        await props.onExit?.(content);
      } catch (error) {
        console.error("Toast onExit failed", error);
      } finally {
        if (generation === current) {
          setToast(null);
        }
      }
    }, props.duration ?? 3000);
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
    <Context value={{ send: send as (content: Record<string, unknown>) => void }}>
      <div
        {...rest}
        class={["compeer-toast-container", props.class]}
        data-compeer-component="Toast.Container"
      >
        {props.children(state)}
      </div>
    </Context>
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
