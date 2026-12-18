import { useParams } from "@solidjs/router";
import { Border, Box, Spaced, Text } from "@compeer-ai/ui";
import { ArrowUpRight } from "lucide-solid";
import { createSignal, Show } from "solid-js";
import { Cards } from "../components/Cards";
import { Github } from "../components/icons/Github";
import { Link } from "../components/Link";
import { Stack } from "../components/Stack";
import { ViewToggle, type ListView } from "../components/ViewToggle";
import { ServiceViewPage } from "./ServiceViewPage";
import { UtilityPage } from "./UtilityPage";

function LinksContent() {
  const [view, setView] = createSignal<ListView>("cards");
  const links = [
    { href: "https://example.com", title: "Repository", description: "Example source repository" },
    { href: "https://example.com", title: "Project", description: "Example project page" },
  ];

  return (
    <Spaced.VerticalMedium>
      <Box class="flex justify-end">
        <ViewToggle view={view()} onChange={setView} label="Links view" />
      </Box>
      <Show when={view() === "cards"} fallback={
        <Border.All class="rounded-md bg-gray-300/4">
          <Stack data={links}>
            {(link) => (
              <a href={link.href} target="_blank" rel="noopener noreferrer" class="group flex items-center justify-between gap-3 px-5 py-3">
                <Spaced.HorizontalSmall class="items-center">
                  <Github width={20} height={20} />
                  <Box>
                    <Text.Base>{link.title}</Text.Base>
                    <Text.Base>{link.description}</Text.Base>
                  </Box>
                </Spaced.HorizontalSmall>
                <Box class="opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all">
                  <ArrowUpRight size={12} />
                </Box>
              </a>
            )}
          </Stack>
        </Border.All>
      }>
        <Cards data={links} class="sm:grid-cols-3">
          {(link) => (
            <Link href={link.href} title={link.title} description={link.description}>
              <Github width={20} height={20} />
            </Link>
          )}
        </Cards>
      </Show>
    </Spaced.VerticalMedium>
  );
}

export function LinksPage() {
  const params = useParams();
  return params.utility ? (
    <UtilityPage variant="links">
      <LinksContent />
    </UtilityPage>
  ) : (
    <ServiceViewPage variant="links">
      <LinksContent />
    </ServiceViewPage>
  );
}
