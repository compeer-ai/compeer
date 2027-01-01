import { Animated, Box, Section, Spaced, Text } from "@compeer-ai/ui";
import { useParams } from "@solidjs/router";
import { ServiceSidebar, type ServiceView } from "../components/ServiceSidebar";
import { SecondaryHeader } from "../components/SecondaryHeader";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { Documentation } from "../components/Documentation";
import { TopologyBoundary } from "../components/Topology";
import { useWrangledTopology } from "../hooks/useWrangledTopology";

export function ServiceViewPage(props: {
  variant: Exclude<ServiceView, "utilities">;
  children?: JSX.Element;
}) {
  const params = useParams();
  const { documentation } = useWrangledTopology();

  return (
    <Section class="flex flex-col flex-1">
      <SecondaryHeader>
        {params.layer ?? params.exposedService ?? ""}
      </SecondaryHeader>
      <Box class="flex flex-1">
        <ServiceSidebar variant={props.variant} />
        <Animated.GrowBlurFadeIn class="flex-1 min-w-0">
          <Box class="p-7">
            <Spaced.VerticalMedium>
              <Show when={props.variant === "documentation"}>
                <TopologyBoundary>
                  <Show
                    when={documentation()}
                    fallback={
                      <Text.Base>No documentation available.</Text.Base>
                    }
                  >
                    {(markdown) => <Documentation markdown={markdown()} />}
                  </Show>
                </TopologyBoundary>
              </Show>
              {props.children}
            </Spaced.VerticalMedium>
          </Box>
        </Animated.GrowBlurFadeIn>
      </Box>
    </Section>
  );
}
