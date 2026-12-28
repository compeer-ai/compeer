import { Box, Container, Spaced, Text } from "@compeer-ai/ui";
import { A } from "@solidjs/router";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <Box class="w-full border-t border-gray-300/20">
      <Container.Large class="p-7">
        <Spaced.HorizontalLarge class="justify-between">
          <Box class="flex flex-col justify-between">
            <Spaced.VerticalSmall class="items-start text-left">
              <A href="/" aria-label="Compeer home">
                <Logo height={10} />
              </A>
              <Text.Small>Tooling for Agentic Engineering DevX</Text.Small>
            </Spaced.VerticalSmall>
            <Text.Small>© {new Date().getFullYear()} Compeer</Text.Small>
          </Box>
          <Spaced.HorizontalLarge>
            <Spaced.VerticalMedium>
              <Spaced.HorizontalSmall>
                <A href="/docs/foundation"><Text.Small>Foundation</Text.Small></A>
              </Spaced.HorizontalSmall>
              <Spaced.HorizontalSmall>
                <A href="/docs/topology"><Text.Small>Topology</Text.Small></A>
              </Spaced.HorizontalSmall>
              <Spaced.HorizontalSmall>
                <A href="/docs/blueprint"><Text.Small>Blueprint</Text.Small></A>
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
