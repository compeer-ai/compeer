import { Border, Box, Card, Spaced, Text } from "@compeer-ai/ui";
import { createSignal, Show } from "solid-js";
import { Search } from "../components/Search";
import { Stack } from "../components/Stack";
import { ServiceViewPage } from "./ServiceViewPage";
import { Cards } from "../components/Cards";
import { ViewToggle, type ListView } from "../components/ViewToggle";

export function LayersPage() {
  const data = ["Authentication", "Processing", "Storage"];
  const [search, setSearch] = createSignal("");
  const [view, setView] = createSignal<ListView>("stack");
  const layers = () => data.filter((layer) =>
    layer.toLowerCase().includes(search().toLowerCase()),
  );

  return (
    <ServiceViewPage variant="layers">
      <Spaced.VerticalMedium>
        <Box class="flex items-center justify-between gap-3">
          <Search setState={setSearch} />
          <ViewToggle view={view()} onChange={setView} label="Layers view" />
        </Box>
        <Show when={layers().length}>
          <Show when={view() === "stack"} fallback={
            <Cards data={layers()} class="sm:grid-cols-2 lg:grid-cols-3">
              {(layer) => <Card.Container class="h-full bg-gray-300/4 p-5"><Text.Base>{layer}</Text.Base></Card.Container>}
            </Cards>
          }>
          <Border.All class="rounded-md bg-gray-300/4">
            <Stack data={layers()}>
                {(layer) => (
                  <Box class="py-3 px-5">
                    <Text.Base>{layer}</Text.Base>
                  </Box>
                )}
            </Stack>
          </Border.All>
          </Show>
        </Show>
      </Spaced.VerticalMedium>
    </ServiceViewPage>
  );
}
