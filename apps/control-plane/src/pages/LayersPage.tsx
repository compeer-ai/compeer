import { Border, Box, Stack, Spaced, Text } from "@compeer-ai/ui";
import { createSignal, For, Show } from "solid-js";
import { Search } from "../components/Search";
import { ServiceViewPage } from "./ServiceViewPage";

export function LayersPage() {
  const data = ["Authentication", "Processing", "Storage"];
  const [search, setSearch] = createSignal("");
  const layers = () => data.filter((layer) =>
    layer.toLowerCase().includes(search().toLowerCase()),
  );

  return (
    <ServiceViewPage variant="layers">
      <Spaced.VerticalMedium>
        <Search onChange={setSearch} />
        <Show when={layers().length}>
          <Border.All class="rounded-md bg-gray-300/4">
            <Stack.Container class="divide-y divide-gray-300/20">
              <For each={layers()}>
                {(layer) => (
                  <Box class="py-3 px-5">
                    <Text.Base>{layer}</Text.Base>
                  </Box>
                )}
              </For>
            </Stack.Container>
          </Border.All>
        </Show>
      </Spaced.VerticalMedium>
    </ServiceViewPage>
  );
}
