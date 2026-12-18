import { Box, Card, Heading, Spaced, Text } from "@compeer-ai/ui";
import { A } from "@solidjs/router";
import { ArrowUpRight } from "lucide-solid";
import { InstanceStats, type InstanceData } from "./InstanceStats";

export function InstanceCard(props: { instance: InstanceData }) {
  return (
    <A
      href={`/instances/${encodeURIComponent(props.instance.name)}/exposed-services`}
      class="block h-full group"
    >
      <Card.Container class="h-full bg-gray-300/4">
        <Spaced.VerticalMedium class="p-5">
          <Card.Header>
            <Box class="flex items-center justify-between">
              <Heading.Medium>{props.instance.name}</Heading.Medium>
              <Box class="opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all">
                <ArrowUpRight size={15} />
              </Box>
            </Box>
          </Card.Header>
          <Card.Body>
            <InstanceStats instance={props.instance} />
          </Card.Body>
        </Spaced.VerticalMedium>
        <Card.Footer class="px-5 py-3 border-t border-gray-300/15">
          <Spaced.HorizontalSmall class="items-center">
            <Text.Base class="text-green-800 text-xl">•</Text.Base>
            <Text.Base>Online</Text.Base>
          </Spaced.HorizontalSmall>
        </Card.Footer>
      </Card.Container>
    </A>
  );
}
