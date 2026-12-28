import { Animated, Box, Section, Spaced } from "@compeer-ai/ui";
import { useParams } from "@solidjs/router";
import { ServiceSidebar, type ServiceView } from "../components/ServiceSidebar";
import { decodeParam } from "../decodeParam";
import { SecondaryHeader } from "../components/SecondaryHeader";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import {
  Documentation,
  exampleDocumentation,
} from "../components/Documentation";

export function ServiceViewPage(props: {
  variant: Exclude<ServiceView, "utilities">;
  children?: JSX.Element;
}) {
  const params = useParams();
  return (
    <Section class="flex flex-col flex-1">
      <SecondaryHeader>{decodeParam(params.layer ?? params.service)}</SecondaryHeader>
      <Box class="flex flex-1">
        <ServiceSidebar variant={props.variant} />
        <Animated.GrowBlurFadeIn class="flex-1 min-w-0">
          <Box class="p-7">
            <Spaced.VerticalMedium>
              <Show when={props.variant === "documentation"}>
                <Documentation markdown={exampleDocumentation} />
              </Show>
              {props.children}
            </Spaced.VerticalMedium>
          </Box>
        </Animated.GrowBlurFadeIn>
      </Box>
    </Section>
  );
}
