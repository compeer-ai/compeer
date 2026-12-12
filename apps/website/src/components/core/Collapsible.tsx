import { createContext, splitProps } from "solid-js";
import type { JSX } from "solid-js";
import type { Props as _Props } from "./types";
import { createToggle } from "./createToggle";
import type { ToggleLifecycle } from "./createToggle";

interface CollapsibleState {
  readonly opened: boolean;
  onClick: () => void;
}

interface Props extends Omit<_Props<HTMLDivElement>, "children">, ToggleLifecycle {
  children: (state: CollapsibleState) => JSX.Element;
}

const CollapsibleContext = createContext<CollapsibleState>();

function Container(props: _Props<HTMLDivElement>) {
  return (
    <div
      {...props}
      class={`compeer-collapsible-container ${props.class ?? ""}`.trim()}
      data-compeer-component="Collapsible.Container"
    >
      {props.children}
    </div>
  );
}

function Trigger(props: Props) {
  const [local, rest] = splitProps(props, ["children", "class", "onEnter", "onExit"]);
  const toggle = createToggle(local);
  const state: CollapsibleState = {
    get opened() {
      return toggle.opened();
    },
    onClick: toggle.onClick,
  };

  return (
    <CollapsibleContext.Provider value={state}>
      <div
        {...rest}
        class={`compeer-collapsible-trigger ${local.class ?? ""}`.trim()}
        data-compeer-component="Collapsible.Trigger"
        data-compeer-parent-component="Collapsible"
      >
        {local.children(state)}
      </div>
    </CollapsibleContext.Provider>
  );
}

export const Collapsible = { Container, Trigger, CollapsibleContext };
