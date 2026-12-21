import { Animated, Border, Box, Section, Spaced } from "@compeer-ai/ui";
import { createSignal, Show } from "solid-js";
import { Cards } from "../components/Cards";
import { Search } from "../components/Search";
import { SecondaryHeader } from "../components/SecondaryHeader";
import { InstanceCard } from "../components/InstanceCard";
import { InstanceStackItem } from "../components/InstanceStackItem";
import { Stack } from "../components/Stack";
import { ViewToggle } from "../components/ViewToggle";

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
  const [view, setView] = createSignal<"cards" | "stack">("cards");
  const instances = () =>
    data.filter((instance) =>
      instance.name.toLowerCase().includes(search().toLowerCase()),
    );

  return (
    <>
      <SecondaryHeader>Instances</SecondaryHeader>
      <Animated.GrowBlurFadeIn>
        <Section class="p-7">
          <Spaced.VerticalMedium>
            <Box class="flex items-center justify-between gap-3">
              <Search setState={setSearch} />
              <ViewToggle
                view={view()}
                onChange={setView}
                label="Instance view"
              />
            </Box>
            <Show when={instances().length}>
              <Show
                when={view() === "cards"}
                fallback={
                  <Border.All class="rounded-md bg-gray-300/4">
                    <Stack data={instances()}>
                      {(instance) => <InstanceStackItem instance={instance} />}
                    </Stack>
                  </Border.All>
                }
              >
                <Cards data={instances()} class="sm:grid-cols-2 lg:grid-cols-3">
                  {(instance) => <InstanceCard instance={instance} />}
                </Cards>
              </Show>
            </Show>
          </Spaced.VerticalMedium>
        </Section>
      </Animated.GrowBlurFadeIn>
    </>
  );
}
