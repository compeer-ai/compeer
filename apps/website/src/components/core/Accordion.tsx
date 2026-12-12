import { createContext, splitProps } from "solid-js";
import type { JSX } from "solid-js";
import type { Props as _Props } from "./types";
import { createToggle } from "./createToggle";
import type { ToggleLifecycle } from "./createToggle";

interface TriggerState {
  readonly opened: boolean;
  onClick: () => void;
}

interface Props extends Omit<_Props<HTMLDivElement>, "children">, ToggleLifecycle {
  children: (state: TriggerState) => JSX.Element;
}

const TriggerContext = createContext<TriggerState>();

function Container(props: _Props<HTMLDivElement>) {
  return (
    <div
      {...props}
      class={`compeer-accordion-container ${props.class ?? ""}`.trim()}
      data-compeer-component="Accordion.Container"
    >
      {props.children}
    </div>
  );
}

function Item(props: _Props<HTMLDivElement>) {
  return (
    <div
      {...props}
      class={`compeer-accordion-item ${props.class ?? ""}`.trim()}
      data-compeer-component="Accordion.Item"
      data-compeer-parent-component="Accordion"
    >
      {props.children}
    </div>
  );
}

function Trigger(props: Props) {
  const [local, rest] = splitProps(props, ["children", "class", "onEnter", "onExit"]);
  const toggle = createToggle(local);
  const state: TriggerState = {
    get opened() {
      return toggle.opened();
    },
    onClick: toggle.onClick,
  };

  return (
    <TriggerContext.Provider value={state}>
      <div
        {...rest}
        class={`compeer-accordion-trigger ${local.class ?? ""}`.trim()}
        data-compeer-component="Accordion.Trigger"
        data-compeer-parent-component="Accordion"
      >
        {local.children(state)}
      </div>
    </TriggerContext.Provider>
  );
}

export const Accordion = { Container, Item, Trigger, TriggerContext };
