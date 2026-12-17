import { Box, Card, Divide, Heading, Spaced, Text } from "@compeer-ai/ui";
import { A } from "@solidjs/router";
import { ArrowUpRight } from "lucide-solid";

export interface InstanceData {
  name: string;
  totalExposedServices: number | null;
  totalServices: number | null;
  totalUtilities: number | null;
}

export function Instance(props: { instance: InstanceData }) {
  return (
    <A
      href={`/instances/${encodeURIComponent(props.instance.name)}/exposed-services`}
      class="block h-full group"
    >
      <Card.Container class="h-full bg-gray-300/4 p-5">
        <Spaced.VerticalLarge>
          <Card.Header>
            <Box class="flex items-center justify-between">
              <Heading.Medium>{props.instance.name}</Heading.Medium>
              <Box class="opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all">
                <ArrowUpRight size={15} />
              </Box>
            </Box>
          </Card.Header>
          <Card.Body>
            <Divide.Vertical class="rounded-md border-gray-300/20 border flex flex-col">
              <Text.Base class="px-3 py-2">
                Exposed services {props.instance.totalExposedServices ?? "—"}
              </Text.Base>
              <Text.Base class="px-3 py-2">
                Services {props.instance.totalServices ?? "—"}
              </Text.Base>
              <Text.Base class="px-3 py-2">
                Utilities {props.instance.totalUtilities ?? "—"}
              </Text.Base>
            </Divide.Vertical>
          </Card.Body>
        </Spaced.VerticalLarge>
      </Card.Container>
    </A>
  );
}
