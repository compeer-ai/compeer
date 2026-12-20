import {
  Animated,
  Border,
  Box,
  Section,
  Spaced,
} from "@compeer-ai/ui";
import { useParams } from "@solidjs/router";
import { createSignal, Show } from "solid-js";
import { Search } from "../components/Search";
import { Stack } from "../components/Stack";
import { ServiceSidebar } from "../components/ServiceSidebar";
import { decodeParam } from "../decodeParam";
import { SecondaryHeader } from "../components/SecondaryHeader";
import { paths } from "../utilities/paths";
import { Cards } from "../components/Cards";
import { ViewToggle, type ListView } from "../components/ViewToggle";
import { NavigationItem } from "../components/NavigationItem";

export function UtilitiesPage() {
  const params = useParams();
  const data = ["Format", "Validate", "Transform"];
  const [search, setSearch] = createSignal("");
  const [view, setView] = createSignal<ListView>("stack");
  const utilityPath = (utility: string) =>
    `${paths.servicePath(params)}/utilities/${encodeURIComponent(utility)}/documentation`;
  const utilities = () =>
    data.filter((utility) =>
      utility.toLowerCase().includes(search().toLowerCase()),
    );

  return (
    <>
      <SecondaryHeader>{decodeParam(params.layer ?? params.service)}</SecondaryHeader>
      <Section class="flex flex-1">
        <ServiceSidebar variant="utilities" />
        <Animated.GrowBlurFadeIn class="flex-1 min-w-0">
          <Box class="p-7">
            <Spaced.VerticalMedium class="w-full">
              <Box class="flex items-center justify-between gap-3">
                <Search setState={setSearch} />
                <ViewToggle
                  view={view()}
                  onChange={setView}
                  label="Utilities view"
                />
              </Box>
              <Show when={utilities().length}>
                <Show
                  when={view() === "stack"}
                  fallback={
                    <Cards
                      data={utilities()}
                      class="sm:grid-cols-2 lg:grid-cols-3"
                    >
                      {(utility) => (
                        <NavigationItem href={utilityPath(utility)} title={utility} view="cards" />
                      )}
                    </Cards>
                  }
                >
                  <Border.All class="rounded-md bg-gray-300/4">
                    <Stack data={utilities()}>
                      {(utility) => (
                        <NavigationItem href={utilityPath(utility)} title={utility} view="stack" />
                      )}
                    </Stack>
                  </Border.All>
                </Show>
              </Show>
            </Spaced.VerticalMedium>
          </Box>
        </Animated.GrowBlurFadeIn>
      </Section>
    </>
  );
}
