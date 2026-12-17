import { Animated, Box, Section, Spaced } from "@compeer-ai/ui";
import { createSignal, For, Show } from "solid-js";
import { Search } from "../components/Search";
import { SecondardHeader } from "../components/SecondardHeader";
import { Instance } from "../components/Instance";

export function InstancesPage() {
  const data = [
    {
      name: "test, 'test",
      totalExposedServices: 2,
      totalServices: 15,
      totalUtilities: 48,
    },
    {
      name: "test",
      totalExposedServices: 4,
      totalServices: 28,
      totalUtilities: 96,
    },
  ];
  const [search, setSearch] = createSignal("");
  const instances = () =>
    data.filter((instance) =>
      instance.name.toLowerCase().includes(search().toLowerCase()),
    );

  return (
    <>
      <SecondardHeader>Instances</SecondardHeader>
      <Animated.GrowBlurFadeIn>
        <Section class="p-7">
          <Spaced.VerticalMedium>
            <Search onChange={setSearch} />
            <Show when={instances().length}>
              <Box class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <For each={instances()}>
                  {(instance) => <Instance instance={instance} />}
                </For>
              </Box>
            </Show>
          </Spaced.VerticalMedium>
        </Section>
      </Animated.GrowBlurFadeIn>
    </>
  );
}
