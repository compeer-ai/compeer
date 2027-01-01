import { useParams } from "@solidjs/router";
import { Border, Box, Card, Heading, Row, Spaced, Text } from "@compeer-ai/ui";
import { createSignal, Show } from "solid-js";
import { Cards } from "../components/Cards";
import { Github } from "../components/icons/Github";
import { Search } from "../components/Search";
import { Stack } from "../components/Stack";
import { TopologyBoundary } from "../components/Topology";
import { useWrangledTopology } from "../hooks/useWrangledTopology";
import { ViewToggle, type ListView } from "../components/ViewToggle";
import { ServiceViewPage } from "./ServiceViewPage";
import { UtilityPage } from "./UtilityPage";

function LinksContent() {
  const { repositories } = useWrangledTopology();
  const [view, setView] = createSignal<ListView>("cards");
  const [search, setSearch] = createSignal("");

  function filteredRepositories() {
    return repositories(search());
  }

  return (
    <Spaced.VerticalMedium>
      <Box class="flex flex-wrap items-center justify-between gap-3">
        <Search setState={setSearch} />
        <ViewToggle view={view()} onChange={setView} label="Links view" />
      </Box>
      <TopologyBoundary>
        <Show
          when={filteredRepositories().length > 0}
          fallback={<Text.Base>No repositories found.</Text.Base>}
        >
          <Show
            when={view() === "cards"}
            fallback={
              <Border.All class="rounded-md bg-gray-300/4">
                <Stack data={filteredRepositories()}>
                  {(repository) => (
                    <Row class="items-center justify-between px-5 py-3">
                      <Spaced.HorizontalSmall class="items-center">
                        <Github width={20} height={20} />
                        <Box>
                          <Text.Base>{repository.name}</Text.Base>
                          <Text.Base class="block">
                            {repository.description}
                          </Text.Base>
                        </Box>
                      </Spaced.HorizontalSmall>
                    </Row>
                  )}
                </Stack>
              </Border.All>
            }
          >
            <Cards data={filteredRepositories()} class="sm:grid-cols-3">
              {(repository) => (
                <Card.Container class="h-full bg-gray-300/4 p-5">
                  <Spaced.VerticalMedium>
                    <Card.Header>
                      <Row class="justify-between">
                        <Spaced.HorizontalSmall class="flex items-center">
                          <Github width={20} height={20} />
                          <Heading.Medium>{repository.name}</Heading.Medium>
                        </Spaced.HorizontalSmall>
                      </Row>
                    </Card.Header>
                    <Card.Body>
                      <Text.Base>{repository.description}</Text.Base>
                    </Card.Body>
                  </Spaced.VerticalMedium>
                </Card.Container>
              )}
            </Cards>
          </Show>
        </Show>
      </TopologyBoundary>
    </Spaced.VerticalMedium>
  );
}

export function LinksPage() {
  const params = useParams();
  return (
    <Show
      when={params.utility}
      fallback={
        <ServiceViewPage variant="links">
          <LinksContent />
        </ServiceViewPage>
      }
    >
      <UtilityPage variant="links">
        <LinksContent />
      </UtilityPage>
    </Show>
  );
}
