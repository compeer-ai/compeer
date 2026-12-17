import { Playground } from "../components/Playground";
import { ServiceViewPage } from "./ServiceViewPage";

export function PlaygroundPage() {
  return (
    <ServiceViewPage variant="playground">
      <Playground examplePayload={'{ "message": "Hello, world!" }'} />
    </ServiceViewPage>
  );
}
