import { Box, Card, Text } from "@compeer-ai/ui";
import { ArrowUpRight } from "@lucide/solid";
import { paths } from "../utilities/paths";

export function HostCard(props: { host: string }) {
  return (
    <a href={paths.hostPath({ host: props.host })} class="block h-full group">
      <Card.Container class="h-full bg-gray-300/4 p-5">
        <Box class="flex items-center justify-between gap-3">
          <Text.Base>{props.host}</Text.Base>
          <Box class="opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all">
            <ArrowUpRight size={15} aria-hidden="true" />
          </Box>
        </Box>
      </Card.Container>
    </a>
  );
}
