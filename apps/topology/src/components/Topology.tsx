import {
  Errored,
  Loading,
  createContext,
  useContext,
  type Accessor,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { useParams } from "@solidjs/router";
import { Text } from "@compeer-ai/ui";
import { useTopology, type Topology } from "../hooks/useTopology";

interface TopologyContextValue {
  host: Accessor<string>;
  topology: Accessor<Topology | null>;
}

const TopologyContext = createContext<TopologyContextValue>();

export function TopologyProvider(props: { children?: JSX.Element }) {
  const params = useParams();
  const host = () => params.host ?? "";
  const topology = useTopology({ host });

  const value: TopologyContextValue = {
    host,
    topology,
  };

  return <TopologyContext value={value}>{props.children}</TopologyContext>;
}

export function useTopologyContext(): TopologyContextValue {
  const context = useContext(TopologyContext);
  if (!context) {
    throw new Error("useTopologyContext must be used inside TopologyProvider");
  }
  return context;
}

export function TopologyBoundary(props: { children?: JSX.Element }) {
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
