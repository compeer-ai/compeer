import {
  Box,
  Container,
  Heading,
  Paragraph,
  Spaced,
  Stack,
  Text,
} from "@compeer-ai/ui";
import { Footer } from "~/components/Footer";
import { Logo } from "~/components/Logo";
import { Navigation } from "~/components/Navigation";

function Hero() {
  return (
    <Spaced.VerticalMedium class="text-left">
      <Heading.Large class="font-bold">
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
            <Spaced.VerticalMedium class="p-5">
              <Spaced.HorizontalMedium class="flex items-center">
                <Logo height={10} />
                <Box class="bg-linear-to-t from-rose-600 via-rose-700 via-30% to-rose-700 text-white h-7 px-2 rounded-md flex items-center justify-center">
                  <Text.Small class="uppercase font-semibold">
                    Foundation
                  </Text.Small>
                </Box>
              </Spaced.HorizontalMedium>
              <Paragraph.Base>
                Foundation is a combination of fullstack tooling to make highly
                flexible, reliable, and performant applications build by Agents.
              </Paragraph.Base>
            </Spaced.VerticalMedium>
            <Spaced.VerticalMedium class="p-5">
              <Spaced.HorizontalMedium class="flex items-center">
                <Logo height={10} />
                <Box class="bg-linear-to-t from-blue-700 via-blue-800 via-30% to-blue-800 text-white h-7 px-2 rounded-md flex items-center justify-center">
                  <Text.Small class="uppercase font-semibold">
                    Topology
                  </Text.Small>
                </Box>
              </Spaced.HorizontalMedium>
              <Paragraph.Base>
                Visualize the management of state, data, and requests,
                regardless of how much code AI has written. You're always in the
                loop.
              </Paragraph.Base>
            </Spaced.VerticalMedium>
            <Spaced.VerticalMedium class="p-5">
              <Spaced.HorizontalMedium class="flex items-center">
                <Logo height={10} />
                <Box class="bg-linear-to-t from-emerald-700 via-emerald-800 via-30% to-emerald-800 text-white h-7 px-2 rounded-md flex items-center justify-center">
                  <Text.Small class="uppercase font-semibold">
                    Blueprint
                  </Text.Small>
                </Box>
              </Spaced.HorizontalMedium>
              <Paragraph.Base>
                How did your Agent get here? Visualize every step your Agent
                made before pushing critical changes.
              </Paragraph.Base>
            </Spaced.VerticalMedium>
          </Stack.Container>
        </Spaced.VerticalLarge>
      </Container.Large>
      <div class="mt-auto">
        <Footer />
      </div>
    </div>
  );
}
