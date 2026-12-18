import { Box, Row, Spaced, Text } from "@compeer-ai/ui";
import { A } from "@solidjs/router";
import { ArrowUpRight } from "lucide-solid";
import { InstanceStats, type InstanceData } from "./InstanceStats";

export function InstanceStackItem(props: { instance: InstanceData }) {
  return (
    <A
      href={`/instances/${encodeURIComponent(props.instance.name)}/exposed-services`}
    >
      <Row class="group flex-wrap items-center justify-between w-full">
        <Spaced.VerticalMedium class="w-full p-5">
          <Row class="flex items-center justify-between">
            <Text.Base>{props.instance.name}</Text.Base>
            <Box class="opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all">
              <ArrowUpRight size={12} />
            </Box>
          </Row>
          <InstanceStats instance={props.instance} />
        </Spaced.VerticalMedium>
        <Spaced.HorizontalSmall class="items-center border-t border-gray-300/15 p-5 py-3 w-full">
          <Text.Base class="text-green-800 text-xl">•</Text.Base>
          <Text.Base>Online</Text.Base>
        </Spaced.HorizontalSmall>
      </Row>
    </A>
  );
}
