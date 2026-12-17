import {
  Animated,
  Border,
  Box,
  Stack,
  Section,
  Spaced,
  Text,
} from "@compeer-ai/ui";
import { A, useParams } from "@solidjs/router";
import { ArrowUpRight } from "lucide-solid";
import { createSignal, For, Show } from "solid-js";
import { Search } from "../components/Search";
import { ServiceSidebar } from "../components/ServiceSidebar";
import { decodeParam } from "../decodeParam";
import { SecondardHeader } from "../components/SecondardHeader";
import { exposedServicePath } from "../paths";

export function UtilitiesPage() {
  const params = useParams();
  const data = ["Format", "Validate", "Transform"];
  const [search, setSearch] = createSignal("");
  const utilities = () =>
    data.filter((utility) =>
      utility.toLowerCase().includes(search().toLowerCase()),
    );

  return (
    <>
    <SecondardHeader>{decodeParam(params.service)}</SecondardHeader>
    <Section class="flex flex-1">
      <ServiceSidebar variant="utilities" />
      <Animated.GrowBlurFadeIn class="flex-1 min-w-0">
      <Box class="p-7">
        <Spaced.VerticalMedium class="w-full">
          <Search onChange={setSearch} />
          <Show when={utilities().length}>
            <Border.All class="rounded-md bg-gray-300/4">
              <Stack.Container class="divide-y divide-gray-300/20">
                <For each={utilities()}>
                  {(utility) => (
                    <A href={`${params.instance ? `${exposedServicePath(params.instance, params.exposedService)}/services` : ""}/${encodeURIComponent(decodeParam(params.service))}/utilities/${encodeURIComponent(utility)}/documentation`}>
                      <Box class="py-3 px-5 flex items-center justify-between group cursor-pointer">
                        <Text.Base>{utility}</Text.Base>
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
    </>
  );
}
