import { Animated, Border, Box, Section, Spaced, Text } from "@compeer-ai/ui";
import { useParams } from "@solidjs/router";
import { createSignal, Show } from "solid-js";
import { Search } from "../components/Search";
import { Stack } from "../components/Stack";
import { ServiceSidebar } from "../components/ServiceSidebar";
import { SecondaryHeader } from "../components/SecondaryHeader";
import { usePaths } from "../hooks/usePaths";
import { Cards } from "../components/Cards";
import { ViewToggle, type ListView } from "../components/ViewToggle";
import { Asset } from "../components/Asset";
import { TopologyBoundary } from "../components/Topology";
import { useWrangledTopology } from "../hooks/useWrangledTopology";

export function UtilitiesPage() {
  const paths = usePaths();
  const params = useParams();
  const { utilities } = useWrangledTopology();
  const [search, setSearch] = createSignal("");
  const [view, setView] = createSignal<ListView>("stack");
  function utilityPath(utility: string) {
    return `${paths.servicePath()}/utilities/${encodeURIComponent(utility)}/documentation`;
  }
  function filteredUtilities() {
    return utilities({ search: search() });
  }

  return (
    <>
      <SecondaryHeader>
        {params.layer ?? params.exposedService ?? ""}
      </SecondaryHeader>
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
              <TopologyBoundary>
                <Show
                  when={filteredUtilities().length}
                  fallback={<Text.Base>No utilities found.</Text.Base>}
                >
                  <Show
                    when={view() === "stack"}
                    fallback={
                      <Cards
                        data={filteredUtilities()}
                        class="sm:grid-cols-2 lg:grid-cols-3"
                      >
                        {(utility) => (
                          <Asset
                            href={utilityPath(utility)}
                            title={utility}
                            view="cards"
                          />
                        )}
                      </Cards>
                    }
                  >
                    <Border.All class="rounded-md bg-gray-300/4">
                      <Stack data={filteredUtilities()}>
                        {(utility) => (
                          <Asset
                            href={utilityPath(utility)}
                            title={utility}
                            view="stack"
                          />
                        )}
                      </Stack>
                    </Border.All>
                  </Show>
                </Show>
              </TopologyBoundary>
            </Spaced.VerticalMedium>
          </Box>
        </Animated.GrowBlurFadeIn>
      </Section>
    </>
  );
}
