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
import { TopologyGate, useTopologyContext } from "../components/Topology";

export function LayersPage() {
  const paths = usePaths();
  const params = useParams();
  const { topology } = useTopologyContext();
  function layerPath(layer: string) {
    return `${paths.servicePath(params)}/layers/${encodeURIComponent(layer)}/utilities`;
  }
  const [search, setSearch] = createSignal("");
  const [view, setView] = createSignal<ListView>("stack");
  function layers() {
    const current = topology();
    if (!current) {
      return [];
    }
    const service = current.exposedServices[params.exposedService ?? ""];
    if (!service) {
      return [];
    }
    const query = search().trim().toLowerCase();
    return Object.keys(service.layers).filter(function (layer) {
      return layer.toLowerCase().includes(query);
    });
  }

  return (
    <ServiceViewPage variant="layers">
      <Spaced.VerticalMedium>
        <Box class="flex items-center justify-between gap-3">
          <Search setState={setSearch} />
          <ViewToggle view={view()} onChange={setView} label="Layers view" />
        </Box>
        <TopologyGate>
          <Show
            when={layers().length}
            fallback={<Text.Base>No layers found.</Text.Base>}
          >
            <Show
              when={view() === "stack"}
              fallback={
                <Cards data={layers()} class="sm:grid-cols-2 lg:grid-cols-3">
                  {(layer) => (
                    <Asset href={layerPath(layer)} title={layer} view="cards" />
                  )}
                </Cards>
              }
            >
              <Border.All class="rounded-md bg-gray-300/4">
                <Stack data={layers()}>
                  {(layer) => (
                    <Asset href={layerPath(layer)} title={layer} view="stack" />
                  )}
                </Stack>
              </Border.All>
            </Show>
          </Show>
        </TopologyGate>
      </Spaced.VerticalMedium>
    </ServiceViewPage>
  );
}
