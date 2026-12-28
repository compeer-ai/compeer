import { Playground } from "../components/Playground";
import { UtilityPage } from "./UtilityPage";
import { ServiceViewPage } from "./ServiceViewPage";
import { useParams } from "@solidjs/router";
import { Show } from "solid-js";

export function PlaygroundPage() {
  const params = useParams();
  return (
    <Show when={params.utility} fallback={
      <ServiceViewPage variant="playground">
        <Playground examplePayload={'{ "message": "Hello, world!" }'} />
      </ServiceViewPage>
    }>
      <UtilityPage variant="playground">
        <Playground examplePayload={'{ "message": "Hello, world!" }'} />
      </UtilityPage>
    </Show>
  );
}
