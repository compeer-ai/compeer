import { Animated, Box, Section, Spaced, Text } from "@compeer-ai/ui";
import { useParams } from "@solidjs/router";
import { UtilitySidebar } from "../components/UtilitySidebar";
import { SecondaryHeader } from "../components/SecondaryHeader";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { Documentation } from "../components/Documentation";
import { TopologyGate, useTopologyContext } from "../components/Topology";

export function UtilityPage(props: {
  variant?: "documentation" | "links" | "playground" | "tree";
  children?: JSX.Element;
}) {
  const params = useParams();
  const { topology } = useTopologyContext();
  const documentation = () => {
    const current = topology();
    if (!current) {
      return null;
    }
    const service = current.exposedServices[params.exposedService ?? ""];
    if (!service) {
      return null;
    }
    const utility = params.utility ? service.utilities[params.utility] : null;
    if (utility?.documentation) {
      return utility.documentation;
    }
    if (params.layer) {
      const layer = service.layers[params.layer];
      if (layer?.documentation) {
        return layer.documentation;
      }
    }
    return service.documentation ?? null;
  };

  return (
    <Section class="flex flex-col flex-1">
      <SecondaryHeader>{params.utility ?? ""}</SecondaryHeader>
      <Box class="flex flex-1">
        <UtilitySidebar variant={props.variant ?? "documentation"} />
        <Animated.GrowBlurFadeIn class="flex-1 min-w-0">
          <Box class="p-7">
            <Spaced.VerticalMedium>
              <Show
                when={
                  props.variant !== "links" &&
                  props.variant !== "playground" &&
                  props.variant !== "tree"
                }
              >
                <TopologyGate>
                  <Show
                    when={documentation()}
                    fallback={
                      <Text.Base>No documentation available.</Text.Base>
                    }
                  >
                    {(markdown) => <Documentation markdown={markdown()} />}
                  </Show>
                </TopologyGate>
              </Show>
              {props.children}
            </Spaced.VerticalMedium>
          </Box>
        </Animated.GrowBlurFadeIn>
      </Box>
    </Section>
  );
}
