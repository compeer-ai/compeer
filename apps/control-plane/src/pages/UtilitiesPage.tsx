import {
  Animated,
  Border,
  Box,
  Card,
  Section,
  Spaced,
  Text,
} from "@compeer-ai/ui";
import { A, useParams } from "@solidjs/router";
import { ArrowUpRight } from "lucide-solid";
import { createSignal, Show } from "solid-js";
import { Search } from "../components/Search";
import { Stack } from "../components/Stack";
import { ServiceSidebar } from "../components/ServiceSidebar";
import { decodeParam } from "../decodeParam";
import { SecondaryHeader } from "../components/SecondaryHeader";
import { exposedServicePath } from "../paths";
import { Cards } from "../components/Cards";
import { ViewToggle, type ListView } from "../components/ViewToggle";

export function UtilitiesPage() {
  const params = useParams();
  const data = ["Format", "Validate", "Transform"];
  const [search, setSearch] = createSignal("");
  const [view, setView] = createSignal<ListView>("stack");
  const utilityPath = (utility: string) =>
    `${params.instance ? `${exposedServicePath(params.instance, params.exposedService)}/services` : ""}/${encodeURIComponent(decodeParam(params.service))}/utilities/${encodeURIComponent(utility)}/documentation`;
  const utilities = () =>
    data.filter((utility) =>
      utility.toLowerCase().includes(search().toLowerCase()),
    );

  return (
    <>
      <SecondaryHeader>{decodeParam(params.service)}</SecondaryHeader>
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
                        <A
                          href={utilityPath(utility)}
                          class="block h-full group"
                        >
                          <Card.Container class="h-full bg-gray-300/4 p-5">
                            <Box class="flex items-center justify-between gap-3">
                              <Text.Base>{utility}</Text.Base>
                              <Box class="opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all">
                                <ArrowUpRight size={12} />
                              </Box>
                            </Box>
                          </Card.Container>
                        </A>
                      )}
                    </Cards>
                  }
                >
                  <Border.All class="rounded-md bg-gray-300/4">
                    <Stack data={utilities()}>
                      {(utility) => (
                        <A href={utilityPath(utility)}>
                          <Box class="py-3 px-5 flex items-center justify-between group cursor-pointer">
                            <Text.Base>{utility}</Text.Base>
                            <Box class="opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 transition-all">
                              <ArrowUpRight size={12} />
                            </Box>
                          </Box>
                        </A>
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
