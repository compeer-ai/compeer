import { Border, Spaced, Stack, Text } from "@compeer-ai/ui";
import { For } from "solid-js";
import { Badge, type LogStatus } from "./Badge";

export interface LogResult {
  status: LogStatus;
  content: string;
}

export function Logs(props: { results: LogResult[] }) {
  return (
    <Border.All class="rounded-md bg-gray-300/4">
      <Stack.Container class="divide-y divide-gray-300/15">
        <For each={props.results}>
          {(result) => (
            <Spaced.HorizontalSmall class="items-center px-5 py-3">
              <Badge status={result.status} />
              <Text.Base>{result.content}</Text.Base>
            </Spaced.HorizontalSmall>
          )}
        </For>
      </Stack.Container>
    </Border.All>
  );
}
