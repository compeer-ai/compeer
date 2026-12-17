import {
  Border,
  Box,
  Divide,
  Section,
  Spaced,
  Text,
} from "@compeer-ai/ui";
import { A, useParams } from "@solidjs/router";
import { createSignal, For, Show } from "solid-js";
import { Search } from "../components/Search";
import { ArrowUpRight } from "lucide-solid";
import { decodeParam } from "../decodeParam";
import { SecondardHeader } from "../components/SecondardHeader";
import { exposedServicePath } from "../paths";

export function ServicesPage() {
  const params = useParams();
  const data = ["test, 'test", "test"];
  const [search, setSearch] = createSignal("");
  const services = () =>
    data.filter((service) =>
      service.toLowerCase().includes(search().toLowerCase()),
    );
  return (
    <>
    <SecondardHeader>{decodeParam(params.exposedService ?? params.service)}</SecondardHeader>
    <Section class="flex">
      <Box class="p-7 flex-1 min-w-0">
        <Spaced.VerticalMedium>
          <Search onChange={setSearch} />
          <Show when={services().length}>
            <Border.All class="rounded-md bg-gray-300/4">
              <Divide.Vertical class="flex flex-col">
                <For each={services()}>
                  {(service) => (
                    <A href={params.instance ? `${exposedServicePath(params.instance, params.exposedService)}/services/${encodeURIComponent(service)}/utilities` : `/${encodeURIComponent(service)}/utilities`}>
                      <Box class="py-3 px-5 flex items-center justify-between group cursor-pointer">
                        <Text.Base>{service}</Text.Base>
                        <Box class="opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 transition-all">
                          <ArrowUpRight size={12} />
                        </Box>
                      </Box>
                    </A>
                  )}
                </For>
              </Divide.Vertical>
            </Border.All>
          </Show>
        </Spaced.VerticalMedium>
      </Box>
    </Section>
    </>
  );
}
