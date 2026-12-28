import { createContext, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { Props as _Props } from "../types";
import { useToggle } from "../hooks/useToggle";
import type { ToggleLifecycle } from "../hooks/useToggle";

interface CollapsibleState {
  readonly opened: boolean;
  onClick: () => void;
}

interface Props extends Omit<_Props<HTMLDivElement>, "children">, ToggleLifecycle {
  children: (state: CollapsibleState) => JSX.Element;
  defaultOpen?: boolean;
}

const CollapsibleContext = createContext<CollapsibleState>();

function Container(props: _Props<HTMLDivElement>) {
  return (
    <div
      {...props}
      class={["compeer-collapsible-container", props.class]}
      data-compeer-component="Collapsible.Container"
    >
      {props.children}
    </div>
  );
}

function Trigger(props: Props) {
  const rest = omit(props, "children", "class", "onEnter", "onExit", "defaultOpen");
  const toggle = useToggle(props, props.defaultOpen);
  const state: CollapsibleState = {
    get opened() {
      return toggle.opened();
    },
    onClick: toggle.onClick,
  };

  return (
    <CollapsibleContext value={state}>
      <div
        {...rest}
        class={["compeer-collapsible-trigger", props.class]}
        data-compeer-component="Collapsible.Trigger"
        data-compeer-parent-component="Collapsible"
      >
        {props.children(state)}
      </div>
    </CollapsibleContext>
  );
}

export const Collapsible = { Container, Trigger, CollapsibleContext };
