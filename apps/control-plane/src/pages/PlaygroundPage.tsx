import { Playground } from "../components/Playground";
import { UtilityPage } from "./UtilityPage";

export function PlaygroundPage() {
  return (
    <UtilityPage variant="playground">
      <Playground examplePayload={'{ "message": "Hello, world!" }'} />
    </UtilityPage>
  );
}
