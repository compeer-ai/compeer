import {
  Animated,
  Border,
  Box,
  Stack,
  Heading,
  Section,
  Spaced,
  Text,
} from "@compeer-ai/ui";
import { A, useParams } from "@solidjs/router";
import { ServicesSidebar } from "../components/ServicesSidebar";
import { createSignal, For, Show } from "solid-js";
import { Search } from "../components/Search";
import { ArrowUpRight } from "lucide-solid";
import { decodeParam } from "../decodeParam";

export function ServicePage() {
  const params = useParams();
  const data = ["test, 'test", "test"];
  const [search, setSearch] = createSignal("");
  const services = () =>
    data.filter((service) =>
      service.toLowerCase().includes(search().toLowerCase()),
    );
  return (
    <Section class="flex flex-1">
      <ServicesSidebar variant="services" />
      <Animated.GrowBlurFadeIn class="flex-1 min-w-0">
      <Box class="p-7">
        <Spaced.VerticalMedium>
          <Heading.Large>{decodeParam(params.service)}</Heading.Large>
          <Search onChange={setSearch} />
          <Show when={services().length}>
            <Border.All class="rounded-md bg-gray-300/4">
              <Stack.Container class="divide-y divide-gray-300/20">
                <For each={services()}>
                  {(service) => (
                    <A href={`/service/${encodeURIComponent(service)}`}>
                      <Box class="py-3 px-5 flex items-center justify-between group cursor-pointer">
                        <Text.Base>{service}</Text.Base>
                        <Box class="opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 transition-all">
                          <ArrowUpRight size={12} />
                        </Box>
                      </Box>
                    </A>
                  )}
                </For>
              </Stack.Container>
            </Border.All>
          </Show>
        </Spaced.VerticalMedium>
      </Box>
      </Animated.GrowBlurFadeIn>
    </Section>
  );
}
