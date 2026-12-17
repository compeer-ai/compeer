import { Animated, Box, Heading, Section, Spaced } from "@compeer-ai/ui";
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
    tree: "Tree",
    layers: "Layers",
  };

  return (
    <Section class="flex flex-col flex-1">
      <SecondardHeader>{decodeParam(params.service)}</SecondardHeader>
      <Box class="flex flex-1">
        <ServiceSidebar variant={props.variant} />
        <Animated.GrowBlurFadeIn class="flex-1 min-w-0">
        <Box class="p-7">
          <Spaced.VerticalMedium>
          <Show when={props.variant === "documentation"}>
              <Heading.Medium>{titles[props.variant]}</Heading.Medium>
            </Show>
            {props.children}
          </Spaced.VerticalMedium>
        </Box>
        </Animated.GrowBlurFadeIn>
      </Box>
    </Section>
  );
}
