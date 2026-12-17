import {
  Animated,
  Section,
  Box,
  Spaced,
  Border,
  Stack,
  Text,
} from "@compeer-ai/ui";
import { createSignal, For, Show } from "solid-js";
import { A, useParams } from "@solidjs/router";
import { Search } from "../components/Search";
import { CountedContent } from "../components/CountedContent";
import { ArrowUpRight } from "lucide-solid";
import { SecondardHeader } from "../components/SecondardHeader";
import { exposedServicePath } from "../paths";

export function ExposedServicesPage() {
  const params = useParams();
  const data = ["test, 'test", "test"];
  const [search, setSearch] = createSignal("");
  const services = () =>
    data.filter((service) =>
      service.toLowerCase().includes(search().toLowerCase()),
    );
  return (
    <>
      <SecondardHeader>Exposed Services</SecondardHeader>
      <Animated.GrowBlurFadeIn>
        <Section class="p-7">
          <Spaced.VerticalMedium>
            <Search onChange={setSearch} />
            <Show when={services().length}>
              <Border.All class="rounded-md bg-gray-300/4">
                <Stack.Container class="divide-y divide-gray-300/20">
                  <For each={services()}>
                    {(service) => (
                      <Box>
                        <A
                          href={`${exposedServicePath(params.instance, service)}/services`}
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
                  </For>
                </Stack.Container>
              </Border.All>
            </Show>
          </Spaced.VerticalMedium>
        </Section>
      </Animated.GrowBlurFadeIn>
    </>
  );
}
