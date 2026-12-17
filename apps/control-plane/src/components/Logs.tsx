import { Stack, Spaced, Text } from "@compeer-ai/ui";
import { For } from "solid-js";
import { Badge, type LogStatus } from "./Badge";

export interface LogResult {
  status: LogStatus;
  content: string;
}

export function Logs(props: { results: LogResult[] }) {
  return (
    <Stack.Container class="border border-gray-300/20 rounded-md divide-y divide-gray-300/20">
      <For each={props.results}>
        {(result) => (
          <Spaced.HorizontalSmall class="items-center px-5 py-3">
            <Badge status={result.status} />
            <Text.Base>{result.content}</Text.Base>
          </Spaced.HorizontalSmall>
        )}
      </For>
    </Stack.Container>
  );
}
