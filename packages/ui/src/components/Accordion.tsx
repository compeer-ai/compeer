import { createContext, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { Props as _Props } from "../types";
import { useToggle } from "../hooks/useToggle";
import type { ToggleLifecycle } from "../hooks/useToggle";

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
      class={["compeer-accordion-container", props.class]}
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
      class={["compeer-accordion-item", props.class]}
      data-compeer-component="Accordion.Item"
      data-compeer-parent-component="Accordion"
    >
      {props.children}
    </div>
  );
}

function Trigger(props: Props) {
  const children = props.children;
  const rest = omit(props, "children", "class", "onEnter", "onExit");
  const toggle = useToggle(props);
  const state: TriggerState = {
    get opened() {
      return toggle.opened();
    },
    onClick: toggle.onClick,
  };

  return (
    <TriggerContext value={state}>
      <div
        {...rest}
        class={["compeer-accordion-trigger", props.class]}
        data-compeer-component="Accordion.Trigger"
        data-compeer-parent-component="Accordion"
      >
        {children(state)}
      </div>
    </TriggerContext>
  );
}

export const Accordion = { Container, Item, Trigger, TriggerContext };
