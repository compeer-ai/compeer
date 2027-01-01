import { Box, Card, Row, Spaced, Text } from "@compeer-ai/ui";
import { ArrowUpRight } from "@lucide/solid";
import { usePaths } from "../hooks/usePaths";

export function HostCard(props: { host: string }) {
  const paths = usePaths();
  const href = paths.hostPath({ host: props.host });
  return (
    <a href={href} class="block h-full group">
      <Card.Container class="h-full bg-gray-300/4 p-5">
        <Row class="items-center justify-between">
          <Spaced.HorizontalSmall class="items-center">
            <Text.Base>{props.host}</Text.Base>
          </Spaced.HorizontalSmall>
          <Box class="opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all">
            <ArrowUpRight size={15} aria-hidden="true" />
          </Box>
        </Row>
      </Card.Container>
    </a>
  );
}
