import { Box, Spaced, Text } from "@compeer-ai/ui";
import { ArrowUpRight } from "@lucide/solid";
import { usePaths } from "../hooks/usePaths";

export function HostStackItem(props: { host: string }) {
  const paths = usePaths();
  const href = paths.hostPath({ host: props.host });
  return (
    <a href={href} class="block group">
      <Spaced.HorizontalSmall class="w-full items-center justify-between py-3 px-5">
        <Text.Base>{props.host}</Text.Base>
        <Box class="opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all">
          <ArrowUpRight size={12} aria-hidden="true" />
        </Box>
      </Spaced.HorizontalSmall>
    </a>
  );
}
