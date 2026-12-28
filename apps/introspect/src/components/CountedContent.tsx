import { Box, Text } from "@compeer-ai/ui";
import type { JSX } from "@solidjs/web";
import { IncrementingNumber } from "./IncrementingNumber";

export function CountedContent(props: {
  count: number;
  children: JSX.Element;
  countContent: JSX.Element;
}) {
  return (
    <Box class="flex items-center gap-3">
      {props.children}
      <Text.Base><IncrementingNumber value={props.count} /> {props.countContent}</Text.Base>
    </Box>
  );
}
