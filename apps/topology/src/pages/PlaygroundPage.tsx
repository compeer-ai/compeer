import { useParams } from "@solidjs/router";
import { Show } from "solid-js";
import { Playground } from "../components/Playground";
import { TopologyGate, useTopologyContext } from "../components/Topology";
import { UtilityPage } from "./UtilityPage";
import { ServiceViewPage } from "./ServiceViewPage";

export function PlaygroundPage() {
  const params = useParams();
  const { topology } = useTopologyContext();
  const examplePayload = () => {
    const current = topology();
    if (!current) {
      return '{ "message": "Hello, world!" }';
    }
    const service = current.exposedServices[params.exposedService ?? ""];
    if (!service) {
      return '{ "message": "Hello, world!" }';
    }
    if (params.utility) {
      const utility = service.utilities[params.utility];
      if (utility?.input !== null && utility?.input !== undefined) {
        return JSON.stringify(utility.input, null, 2);
      }
    }
    if (params.layer) {
      const layer = service.layers[params.layer];
      if (layer?.input !== null && layer?.input !== undefined) {
        return JSON.stringify(layer.input, null, 2);
      }
    }
    return '{ "message": "Hello, world!" }';
  };

  return (
    <Show
      when={params.utility}
      fallback={
        <ServiceViewPage variant="playground">
          <TopologyGate>
            <Playground examplePayload={examplePayload()} />
          </TopologyGate>
        </ServiceViewPage>
      }
    >
      <UtilityPage variant="playground">
        <TopologyGate>
          <Playground examplePayload={examplePayload()} />
        </TopologyGate>
      </UtilityPage>
    </Show>
  );
}
