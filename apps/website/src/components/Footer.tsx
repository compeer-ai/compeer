import { Box, Container, Spaced, Text } from "@compeer-ai/ui";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <Box class="w-full border-t border-gray-300/20">
      <Container.Large class="p-7">
        <Spaced.HorizontalLarge class="justify-between">
          <Box class="flex flex-col justify-between">
            <Spaced.VerticalSmall class="items-start text-left">
              <a href="/" aria-label="Compeer home">
                <Logo height={10} />
              </a>
              <Text.Small>Tooling for Agentic Engineering DevX</Text.Small>
            </Spaced.VerticalSmall>
            <Text.Small>© {new Date().getFullYear()} Compeer</Text.Small>
          </Box>
          <Spaced.HorizontalLarge>
            <Spaced.VerticalMedium>
              <Spaced.HorizontalSmall>
                <a href="/docs/foundation"><Text.Small>Foundation</Text.Small></a>
              </Spaced.HorizontalSmall>
              <Spaced.HorizontalSmall>
                <a href="/docs/topology"><Text.Small>Topology</Text.Small></a>
              </Spaced.HorizontalSmall>
              <Spaced.HorizontalSmall>
                <a href="/docs/blueprint"><Text.Small>Blueprint</Text.Small></a>
              </Spaced.HorizontalSmall>
            </Spaced.VerticalMedium>
            <Spaced.VerticalMedium>
              <Spaced.HorizontalSmall>
                <Text.Small>Legal</Text.Small>
              </Spaced.HorizontalSmall>
              <Spaced.HorizontalSmall>
                <Text.Small>Contact</Text.Small>
              </Spaced.HorizontalSmall>
            </Spaced.VerticalMedium>
          </Spaced.HorizontalLarge>
        </Spaced.HorizontalLarge>
      </Container.Large>
    </Box>
  );
}
