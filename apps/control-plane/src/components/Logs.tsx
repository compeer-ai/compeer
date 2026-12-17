import { Divide, Spaced, Text } from "@compeer-ai/ui";
import { For } from "solid-js";
import { Badge, type LogStatus } from "./Badge";

export interface LogResult {
  status: LogStatus;
  content: string;
}

export function Logs(props: { results: LogResult[] }) {
  return (
    <Divide.Vertical class="border border-gray-300/20 rounded-md flex flex-col">
      <For each={props.results}>
        {(result) => (
          <Spaced.HorizontalSmall class="items-center px-5 py-3">
            <Badge status={result.status} />
            <Text.Base>{result.content}</Text.Base>
          </Spaced.HorizontalSmall>
        )}
      </For>
    </Divide.Vertical>
  );
}
