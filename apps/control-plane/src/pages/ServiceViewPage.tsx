import { Box, Heading, Section, Spaced } from "@compeer-ai/ui";
import { useParams } from "@solidjs/router";
import { ServiceSidebar, type ServiceView } from "../components/ServiceSidebar";
import { decodeParam } from "../decodeParam";
import { SecondardHeader } from "../components/SecondardHeader";
import type { JSX } from "solid-js";
import { Show } from "solid-js";

export function ServiceViewPage(props: {
  variant: Exclude<ServiceView, "utilities">;
  children?: JSX.Element;
}) {
  const params = useParams();
  const titles = {
    documentation: "Documentation",
    links: "Links",
    playground: "Playground",
    logs: "Logs",
  };

  return (
    <Section class="flex flex-col flex-1">
      <SecondardHeader>{decodeParam(params.service)}</SecondardHeader>
      <Box class="flex flex-1">
        <ServiceSidebar variant={props.variant} />
        <Box class="p-7 flex-1 min-w-0">
          <Spaced.VerticalMedium>
          <Show when={props.variant !== "links" && props.variant !== "logs" && props.variant !== "playground"}>
              <Heading.Medium>{titles[props.variant]}</Heading.Medium>
            </Show>
            {props.children}
          </Spaced.VerticalMedium>
        </Box>
      </Box>
    </Section>
  );
}
