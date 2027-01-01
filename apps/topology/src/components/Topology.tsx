import {
  Errored,
  Loading,
  createContext,
  createMemo,
  useContext,
  type Accessor,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { useParams } from "@solidjs/router";
import { Text } from "@compeer-ai/ui";
import { fetchTopology, type Topology } from "../utilities/topology";

interface TopologyContextValue {
  host: Accessor<string>;
  topology: Accessor<Topology | null>;
}

const TopologyContext = createContext<TopologyContextValue>();

export function TopologyProvider(props: { children?: JSX.Element }) {
  const params = useParams();
  const host = () => params.host ?? "";
  const topology = createMemo<Topology | null>(function () {
    const current = host();
    if (current.length === 0) {
      return null;
    }
    return fetchTopology(current);
  });

  const value: TopologyContextValue = {
    host,
    topology,
  };

  return <TopologyContext value={value}>{props.children}</TopologyContext>;
}

export function useTopology(): TopologyContextValue {
  const context = useContext(TopologyContext);
  if (!context) {
    throw new Error("useTopology must be used inside TopologyProvider");
  }
  return context;
}

export function TopologyGate(props: { children?: JSX.Element }) {
  return (
    <Errored
      fallback={(error) => (
        <Text.Base role="alert">
          Unable to load topology: {String(error())}
        </Text.Base>
      )}
    >
      <Loading fallback={<Text.Base>Loading topology…</Text.Base>}>
        {props.children}
      </Loading>
    </Errored>
  );
}
