import { Spaced, Text } from "@compeer-ai/ui";
import { Badge, type LogStatus } from "./Badge";
import { Stack } from "./Stack";

export interface LogResult {
  status: LogStatus;
  content: string;
}

export function Logs(props: { results: LogResult[] }) {
  return (
    <Stack data={props.results} class="border border-gray-300/20 rounded-md">
        {(result) => (
          <Spaced.HorizontalSmall class="items-center px-5 py-3">
            <Badge status={result.status} />
            <Text.Base>{result.content}</Text.Base>
          </Spaced.HorizontalSmall>
        )}
    </Stack>
  );
}
