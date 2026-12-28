import { createContext, createSignal, omit, useContext } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { Props } from "../types";

interface MenuState {
  readonly activeIndex: number | undefined;
  setActiveIndex: (index: number) => void;
  nextTriggerIndex: () => number;
  nextItemIndex: () => number;
}

interface TriggerProps extends Omit<Props, "children"> {
  children: (state: { onClick: () => void }) => JSX.Element;
}

interface ItemProps extends Omit<Props, "children"> {
  children: (state: { readonly active: boolean }) => JSX.Element;
}

const Context = createContext<MenuState>();

function Container(props: Props) {
  const [activeIndex, setActiveIndex] = createSignal<number>();
  let triggerIndex = 0;
  let itemIndex = 0;
  const state: MenuState = {
    get activeIndex() { return activeIndex(); },
    setActiveIndex,
    nextTriggerIndex: () => triggerIndex++,
    nextItemIndex: () => itemIndex++,
  };
  return <Context value={state}><div {...props} class={["compeer-menu-container", props.class]} data-compeer-component="Menu.Container">{props.children}</div></Context>;
}

function useMenu() {
  const state = useContext(Context);
  if (!state) throw new Error("Menu components must be used inside Menu.Container");
  return state;
}

function Trigger(props: TriggerProps) {
  const state = useMenu();
  const index = state.nextTriggerIndex();
  const rest = omit(props, "children", "class");
  function onClick() { state.setActiveIndex(index); }
  return <div {...rest} class={["compeer-menu-trigger", props.class]} data-compeer-component="Menu.Trigger" data-compeer-parent-component="Menu">{props.children({ onClick })}</div>;
}

function Item(props: ItemProps) {
  const state = useMenu();
  const index = state.nextItemIndex();
  const rest = omit(props, "children", "class");
  return <div {...rest} class={["compeer-menu-item", props.class]} data-compeer-component="Menu.Item" data-compeer-parent-component="Menu">{props.children({ get active() { return state.activeIndex === index; } })}</div>;
}

export const Menu = { Container, Trigger, Item, Context };
