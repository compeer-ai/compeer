import {
  Box,
  Container,
  Heading,
  Paragraph,
  Spaced,
  Stack,
  Text,
} from "@compeer-ai/ui";
import { ArrowUpRight } from "@lucide/solid";
import { Footer } from "~/components/Footer";
import { Navigation } from "~/components/Navigation";
import { BlueprintLogo } from "~/components/BlueprintLogo";
import { FoundationLogo } from "~/components/FoundationLogo";
import { TopologyLogo } from "~/components/TopologyLogo";

function Hero() {
  return (
    <Spaced.VerticalMedium class="text-left">
      <Heading.Large class="font-semibold">
        Tooling for Agentic Engineering DevX
      </Heading.Large>
      <Paragraph.Base>
        Tools to help you collaborate with Agents to build the next generation
        of quality software. A project by{" "}
        <a href="https://liamgrossman.com">
          <Text.Base class="underline decoration-gray-300/30 text-gray-300">
            Liam Grossman
          </Text.Base>
        </a>
      </Paragraph.Base>
    </Spaced.VerticalMedium>
  );
}

export default function Home() {
  return (
    <div class="flex min-h-dvh flex-col">
      <Navigation />
      <Container.Large class="p-7">
        <Spaced.VerticalLarge>
          <Hero />
          <Stack.Container class="divide-y divide-gray-300/15 border border-gray-300/20 rounded-md bg-gray-300/4">
            <a
              href="/docs/foundation"
              class="group block focus-visible:outline focus-visible:outline-2"
            >
              <Spaced.VerticalMedium class="p-5">
                <Spaced.HorizontalMedium class="flex items-center">
                  <FoundationLogo />
                  <Box class="ml-auto opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all">
                    <ArrowUpRight size={12} />
                  </Box>
                </Spaced.HorizontalMedium>
                <Paragraph.Base>
                  Foundation is a combination of fullstack tooling to make
                  highly flexible, reliable, and performant applications build
                  by Agents.
                </Paragraph.Base>
              </Spaced.VerticalMedium>
            </a>
            <a
              href="/docs/topology"
              class="group block focus-visible:outline focus-visible:outline-2"
            >
              <Spaced.VerticalMedium class="p-5">
                <Spaced.HorizontalMedium class="flex items-center">
                  <TopologyLogo />
                  <Box class="ml-auto opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all">
                    <ArrowUpRight size={12} />
                  </Box>
                </Spaced.HorizontalMedium>
                <Paragraph.Base>
                  Visualize the management of state, data, and requests,
                  regardless of how much code AI has written. You're always in
                  the loop.
                </Paragraph.Base>
              </Spaced.VerticalMedium>
            </a>
            <a
              href="/docs/blueprint"
              class="group block focus-visible:outline focus-visible:outline-2"
            >
              <Spaced.VerticalMedium class="p-5">
                <Spaced.HorizontalMedium class="flex items-center">
                  <BlueprintLogo />
                  <Box class="ml-auto opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all">
                    <ArrowUpRight size={12} />
                  </Box>
                </Spaced.HorizontalMedium>
                <Paragraph.Base>
                  How did your Agent get here? Visualize every step your Agent
                  made before pushing critical changes.
                </Paragraph.Base>
              </Spaced.VerticalMedium>
            </a>
          </Stack.Container>
        </Spaced.VerticalLarge>
      </Container.Large>
      <Box class="mt-auto">
        <Footer />
      </Box>
    </div>
  );
}
