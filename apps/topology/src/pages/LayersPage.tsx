import { Border, Box, Spaced, Text } from "@compeer-ai/ui";
import { createSignal, Show } from "solid-js";
import { Search } from "../components/Search";
import { Stack } from "../components/Stack";
import { ServiceViewPage } from "./ServiceViewPage";
import { Cards } from "../components/Cards";
import { ViewToggle, type ListView } from "../components/ViewToggle";
import { useParams } from "@solidjs/router";
import { usePaths } from "../hooks/usePaths";
import { Asset } from "../components/Asset";
import { TopologyBoundary } from "../components/Topology";
import { useWrangledTopology } from "../hooks/useWrangledTopology";

export function LayersPage() {
  const paths = usePaths();
  const params = useParams();
  const { layers } = useWrangledTopology();
  function layerPath(layer: string) {
    return `${paths.servicePath(params)}/layers/${encodeURIComponent(layer)}/utilities`;
  }
  const [search, setSearch] = createSignal("");
  const [view, setView] = createSignal<ListView>("stack");
  function filteredLayers() {
    return layers(search());
  }

  return (
    <ServiceViewPage variant="layers">
      <Spaced.VerticalMedium>
        <Box class="flex items-center justify-between gap-3">
          <Search setState={setSearch} />
          <ViewToggle view={view()} onChange={setView} label="Layers view" />
        </Box>
        <TopologyBoundary>
          <Show
            when={filteredLayers().length}
            fallback={<Text.Base>No layers found.</Text.Base>}
          >
            <Show
              when={view() === "stack"}
              fallback={
                <Cards
                  data={filteredLayers()}
                  class="sm:grid-cols-2 lg:grid-cols-3"
                >
                  {(layer) => (
                    <Asset href={layerPath(layer)} title={layer} view="cards" />
                  )}
                </Cards>
              }
            >
              <Border.All class="rounded-md bg-gray-300/4">
                <Stack data={filteredLayers()}>
                  {(layer) => (
                    <Asset href={layerPath(layer)} title={layer} view="stack" />
                  )}
                </Stack>
              </Border.All>
            </Show>
          </Show>
        </TopologyBoundary>
      </Spaced.VerticalMedium>
    </ServiceViewPage>
  );
}
