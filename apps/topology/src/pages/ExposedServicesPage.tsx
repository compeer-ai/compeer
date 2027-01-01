import {
  Animated,
  Section,
  Box,
  Spaced,
  Border,
  Card,
  Row,
  Text,
} from "@compeer-ai/ui";
import { createSignal, Show } from "solid-js";
import { useParams } from "@solidjs/router";
import { Search } from "../components/Search";
import { Stack } from "../components/Stack";
import { CountedContent } from "../components/CountedContent";
import { ArrowUpRight } from "@lucide/solid";
import { SecondaryHeader } from "../components/SecondaryHeader";
import { usePaths } from "../hooks/usePaths";
import { Cards } from "../components/Cards";
import { ViewToggle, type ListView } from "../components/ViewToggle";
import { TopologyBoundary } from "../components/Topology";
import { useWrangledTopology } from "../hooks/useWrangledTopology";

export function ExposedServicesPage() {
  const paths = usePaths();
  const params = useParams();
  const { exposedServices } = useWrangledTopology();
  const [search, setSearch] = createSignal("");
  const [view, setView] = createSignal<ListView>("stack");

  function filteredExposedServices() {
    return exposedServices(search());
  }

  return (
    <>
      <SecondaryHeader>Exposed Services</SecondaryHeader>
      <Animated.GrowBlurFadeIn>
        <Section class="p-7">
          <Spaced.VerticalMedium>
            <Box class="flex items-center justify-between gap-3">
              <Search setState={setSearch} />
              <ViewToggle
                view={view()}
                onChange={setView}
                label="Exposed services view"
              />
            </Box>
            <TopologyBoundary>
              <Show
                when={filteredExposedServices().length}
                fallback={<Text.Base>No exposed services found.</Text.Base>}
              >
                <Show
                  when={view() === "stack"}
                  fallback={
                    <Cards
                      data={filteredExposedServices()}
                      class="sm:grid-cols-2 lg:grid-cols-3"
                    >
                      {(service) => (
                        <a
                          href={`${paths.exposedServicePath({ host: params.host, exposedService: service.name })}/layers`}
                          class="block h-full group"
                        >
                          <Card.Container class="h-full bg-gray-300/4 p-5">
                            <Row>
                              <Spaced.HorizontalSmall class="w-full items-center justify-between">
                                <CountedContent
                                  count={service.layerCount}
                                  countContent="Layers"
                                >
                                  <Text.Base>{service.name}</Text.Base>
                                </CountedContent>
                                <Box class="opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all">
                                  <ArrowUpRight size={12} />
                                </Box>
                              </Spaced.HorizontalSmall>
                            </Row>
                          </Card.Container>
                        </a>
                      )}
                    </Cards>
                  }
                >
                  <Border.All class="rounded-md bg-gray-300/4">
                    <Stack data={filteredExposedServices()}>
                      {(service) => (
                        <Box>
                          <a
                            href={`${paths.exposedServicePath({ host: params.host, exposedService: service.name })}/layers`}
                            class="group py-3 px-5 flex items-center justify-between gap-3"
                          >
                            <CountedContent
                              count={service.layerCount}
                              countContent="Layers"
                            >
                              <Text.Base>{service.name}</Text.Base>
                            </CountedContent>
                            <Box class="opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all">
                              <ArrowUpRight size={12} />
                            </Box>
                          </a>
                        </Box>
                      )}
                    </Stack>
                  </Border.All>
                </Show>
              </Show>
            </TopologyBoundary>
          </Spaced.VerticalMedium>
        </Section>
      </Animated.GrowBlurFadeIn>
    </>
  );
}
