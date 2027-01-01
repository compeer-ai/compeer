import { Animated, Border, Row, Section, Spaced, Text } from "@compeer-ai/ui";
import { useLocation } from "@solidjs/router";
import { createEffect, createSignal, Show } from "solid-js";
import { array, is, safeParse, string, union } from "valibot";
import { Cards } from "../components/Cards";
import { HostCard } from "../components/HostCard";
import { HostStackItem } from "../components/HostStackItem";
import { Search } from "../components/Search";
import { SecondaryHeader } from "../components/SecondaryHeader";
import { Stack } from "../components/Stack";
import { ViewToggle } from "../components/ViewToggle";
import { useHosts } from "../hooks/useHosts";

export function HostsPage() {
  const urlArraySchema = array(string());
  const queryUrlSchema = union([string(), urlArraySchema]);
  const location = useLocation();
  const { hosts, addHost } = useHosts();
  const [search, setSearch] = createSignal("");
  const [view, setView] = createSignal<"cards" | "stack">("cards");

  createEffect(
    function () {
      return location.query.url;
    },
    function (url) {
      const parsed = safeParse(queryUrlSchema, url);
      if (!parsed.success) {
        return;
      }
      let values: string[];
      if (is(urlArraySchema, parsed.output)) {
        values = parsed.output;
      } else {
        values = [parsed.output];
      }
      const [value] = values;
      if (value && value.trim().length > 0) {
        addHost({ url: value });
      }
    },
  );

  const filteredHosts = () =>
    hosts().filter(function (host) {
      return host.toLowerCase().includes(search().toLowerCase());
    });

  return (
    <>
      <SecondaryHeader>Hosts</SecondaryHeader>
      <Animated.GrowBlurFadeIn>
        <Section class="p-7">
          <Spaced.VerticalMedium>
            <Row>
              <Spaced.HorizontalSmall class="w-full items-center justify-between">
                <Search setState={setSearch} />
                <ViewToggle
                  view={view()}
                  onChange={setView}
                  label="Host view"
                />
              </Spaced.HorizontalSmall>
            </Row>
            <Show
              when={filteredHosts().length}
              fallback={<Text.Base>No hosts found.</Text.Base>}
            >
              <Show
                when={view() === "cards"}
                fallback={
                  <Border.All class="rounded-md bg-gray-300/4">
                    <Stack data={filteredHosts()}>
                      {(host) => <HostStackItem host={host} />}
                    </Stack>
                  </Border.All>
                }
              >
                <Cards
                  data={filteredHosts()}
                  class="sm:grid-cols-2 lg:grid-cols-3"
                >
                  {(host) => <HostCard host={host} />}
                </Cards>
              </Show>
            </Show>
          </Spaced.VerticalMedium>
        </Section>
      </Animated.GrowBlurFadeIn>
    </>
  );
}
