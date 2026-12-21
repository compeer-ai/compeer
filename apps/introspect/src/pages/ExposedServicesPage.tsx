import {
  Animated,
  Section,
  Box,
  Spaced,
  Border,
  Card,
  Text,
} from "@compeer-ai/ui";
import { createSignal, Show } from "solid-js";
import { A, useParams } from "@solidjs/router";
import { Search } from "../components/Search";
import { Stack } from "../components/Stack";
import { CountedContent } from "../components/CountedContent";
import { ArrowUpRight } from "lucide-solid";
import { SecondaryHeader } from "../components/SecondaryHeader";
import { paths } from "../utilities/paths";
import { Cards } from "../components/Cards";
import { ViewToggle, type ListView } from "../components/ViewToggle";

export function ExposedServicesPage() {
  const params = useParams();
  const data = ["test, 'test", "test"];
  const [search, setSearch] = createSignal("");
  const [view, setView] = createSignal<ListView>("stack");
  const services = () =>
    data.filter((service) =>
      service.toLowerCase().includes(search().toLowerCase()),
    );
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
            <Show when={services().length}>
              <Show
                when={view() === "stack"}
                fallback={
                  <Cards
                    data={services()}
                    class="sm:grid-cols-2 lg:grid-cols-3"
                  >
                    {(service) => (
                      <A
                        href={`${paths.exposedServicePath({ instance: params.instance, exposedService: service })}/services`}
                        class="block h-full group"
                      >
                        <Card.Container class="h-full bg-gray-300/4 p-5">
                          <Box class="flex items-center justify-between gap-3">
                            <CountedContent count={2} countContent="Services">
                              <Text.Base>{service}</Text.Base>
                            </CountedContent>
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
                  <Stack data={services()}>
                    {(service) => (
                      <Box>
                        <A
                          href={`${paths.exposedServicePath({ instance: params.instance, exposedService: service })}/services`}
                          class="group py-3 px-5 flex items-center justify-between gap-3"
                        >
                          <CountedContent count={2} countContent="Services">
                            <Text.Base>{service}</Text.Base>
                          </CountedContent>
                          <Box class="opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all">
                            <ArrowUpRight size={12} />
                          </Box>
                        </A>
                      </Box>
                    )}
                  </Stack>
                </Border.All>
              </Show>
            </Show>
          </Spaced.VerticalMedium>
        </Section>
      </Animated.GrowBlurFadeIn>
    </>
  );
}
