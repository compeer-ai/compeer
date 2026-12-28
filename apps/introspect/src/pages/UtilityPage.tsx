import { Animated, Box, Section, Spaced } from "@compeer-ai/ui";
import { useParams } from "@solidjs/router";
import { decodeParam } from "../decodeParam";
import { UtilitySidebar } from "../components/UtilitySidebar";
import { SecondaryHeader } from "../components/SecondaryHeader";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import {
  Documentation,
  exampleDocumentation,
} from "../components/Documentation";

export function UtilityPage(props: {
  variant?: "documentation" | "links" | "playground" | "logs" | "tree";
  children?: JSX.Element;
}) {
  const params = useParams();
  return (
    <Section class="flex flex-col flex-1">
      <SecondaryHeader>{decodeParam(params.utility)}</SecondaryHeader>
      <Box class="flex flex-1">
        <UtilitySidebar variant={props.variant ?? "documentation"} />
        <Animated.GrowBlurFadeIn class="flex-1 min-w-0">
          <Box class="p-7">
            <Spaced.VerticalMedium>
              <Show
                when={
                  props.variant !== "links" &&
                  props.variant !== "playground" &&
                  props.variant !== "logs" &&
                  props.variant !== "tree"
                }
              >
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
