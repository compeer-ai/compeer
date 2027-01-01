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
import { TopologyGate, useTopologyContext } from "../components/Topology";

export function ExposedServicesPage() {
  const paths = usePaths();
  const params = useParams();
  const { topology } = useTopologyContext();
  const [search, setSearch] = createSignal("");
  const [view, setView] = createSignal<ListView>("stack");

  function exposedServices() {
    const current = topology();
    if (!current) {
      return [];
    }
    const query = search().trim().toLowerCase();
    return Object.keys(current.exposedServices).filter(function (service) {
      return service.toLowerCase().includes(query);
    });
  }

  function layerCount(service: string) {
    const current = topology();
    if (!current) {
      return 0;
    }
    return Object.keys(current.exposedServices[service]?.layers ?? {}).length;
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
            <TopologyGate>
              <Show
                when={exposedServices().length}
                fallback={<Text.Base>No exposed services found.</Text.Base>}
              >
                <Show
                  when={view() === "stack"}
                  fallback={
                    <Cards
                      data={exposedServices()}
                      class="sm:grid-cols-2 lg:grid-cols-3"
                    >
                      {(service) => (
                        <a
                          href={`${paths.exposedServicePath({ host: params.host, exposedService: service })}/layers`}
                          class="block h-full group"
                        >
                          <Card.Container class="h-full bg-gray-300/4 p-5">
                            <Row>
                              <Spaced.HorizontalSmall class="w-full items-center justify-between">
                                <CountedContent
                                  count={layerCount(service)}
                                  countContent="Layers"
                                >
                                  <Text.Base>{service}</Text.Base>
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
                    <Stack data={exposedServices()}>
                      {(service) => (
                        <Box>
                          <a
                            href={`${paths.exposedServicePath({ host: params.host, exposedService: service })}/layers`}
                            class="group py-3 px-5 flex items-center justify-between gap-3"
                          >
                            <CountedContent
                              count={layerCount(service)}
                              countContent="Layers"
                            >
                              <Text.Base>{service}</Text.Base>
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
            </TopologyGate>
          </Spaced.VerticalMedium>
        </Section>
      </Animated.GrowBlurFadeIn>
    </>
  );
}
