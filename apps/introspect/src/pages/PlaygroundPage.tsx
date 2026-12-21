import { Playground } from "../components/Playground";
import { UtilityPage } from "./UtilityPage";
import { ServiceViewPage } from "./ServiceViewPage";
import { useParams } from "@solidjs/router";

export function PlaygroundPage() {
  const params = useParams();
  if (!params.utility) return (
    <ServiceViewPage variant="playground">
      <Playground examplePayload={'{ "message": "Hello, world!" }'} />
    </ServiceViewPage>
  );
  return (
    <UtilityPage variant="playground">
      <Playground examplePayload={'{ "message": "Hello, world!" }'} />
    </UtilityPage>
  );
}
