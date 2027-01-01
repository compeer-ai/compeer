import { useParams } from "@solidjs/router";
import { Show } from "solid-js";
import { Playground } from "../components/Playground";
import { TopologyBoundary } from "../components/Topology";
import { useWrangledTopology } from "../hooks/useWrangledTopology";
import { UtilityPage } from "./UtilityPage";
import { ServiceViewPage } from "./ServiceViewPage";

export function PlaygroundPage() {
  const params = useParams();
  const { playgroundInput } = useWrangledTopology();
  function examplePayload() {
    const input = playgroundInput();
    if (input !== null && input !== undefined) {
      return JSON.stringify(input, null, 2);
    }
    return '{ "message": "Hello, world!" }';
  }

  return (
    <Show
      when={params.utility}
      fallback={
        <ServiceViewPage variant="playground">
          <TopologyBoundary>
            <Playground examplePayload={examplePayload()} />
          </TopologyBoundary>
        </ServiceViewPage>
      }
    >
      <UtilityPage variant="playground">
        <TopologyBoundary>
          <Playground examplePayload={examplePayload()} />
        </TopologyBoundary>
      </UtilityPage>
    </Show>
  );
}
