import { createContext, createSignal, splitProps, useContext } from "solid-js";
import type { JSX } from "solid-js";
import type { Props as _Props } from "./types";

interface PaginatedState {
  readonly step: number;
  handleNext: () => void;
  handlePrevious: () => void;
}

interface Props extends Omit<_Props<HTMLDivElement>, "children"> {
  children: (state: {
    readonly step: number;
    onClick: () => void;
  }) => JSX.Element;
}

const Context = createContext<PaginatedState>();

function Container(props: _Props<HTMLDivElement>) {
  const [step, setStep] = createSignal(0);
  const state: PaginatedState = {
    get step() {
      return step();
    },
    handleNext: () => setStep((current) => current + 1),
    handlePrevious: () => setStep((current) => Math.max(0, current - 1)),
  };

  return (
    <Context.Provider value={state}>
      <div
        {...props}
        class={`compeer-paginated-container ${props.class ?? ""}`.trim()}
        data-compeer-component="Paginated.Container"
      >
        {props.children}
      </div>
    </Context.Provider>
  );
}

function usePaginated() {
  const state = useContext(Context);
  if (!state)
    throw new Error(
      "Paginated components must be used inside Paginated.Container",
    );
  return state;
}

function Next(props: Props) {
  const state = usePaginated();
  const [local, rest] = splitProps(props, ["children", "class"]);
  return (
    <div
      {...rest}
      class={`compeer-paginated-next ${local.class ?? ""}`.trim()}
      data-compeer-component="Paginated.Next"
      data-compeer-parent-component="Paginated"
    >
      {local.children({
        get step() {
          return state.step;
        },
        onClick: state.handleNext,
      })}
    </div>
  );
}

function Previous(props: Props) {
  const state = usePaginated();
  const [local, rest] = splitProps(props, ["children", "class"]);
  return (
    <div
      {...rest}
      class={`compeer-paginated-previous ${local.class ?? ""}`.trim()}
      data-compeer-component="Paginated.Previous"
      data-compeer-parent-component="Paginated"
    >
      {local.children({
        get step() {
          return state.step;
        },
        onClick: state.handlePrevious,
      })}
    </div>
  );
}

export const Paginated = { Container, Context, Next, Previous };
