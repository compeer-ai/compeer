import { Box, Container, Spaced, Text } from "@compeer-ai/ui";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <Box class="w-full border-t border-gray-300/20">
      <Container.Large class="p-7">
        <Spaced.HorizontalLarge class="justify-between">
          <div class="flex flex-col justify-between">
            <Spaced.VerticalSmall class="items-start text-left">
              <Logo height={10} />
              <Text.Small>Tooling for Agentic Engineering DevX</Text.Small>
            </Spaced.VerticalSmall>
            <Text.Small>© {new Date().getFullYear()} Compeer</Text.Small>
          </div>
          <Spaced.HorizontalLarge>
            <Spaced.VerticalMedium>
              <Spaced.HorizontalSmall>
                <Text.Small>Foundation</Text.Small>
              </Spaced.HorizontalSmall>
              <Spaced.HorizontalSmall>
                <Text.Small>Topology</Text.Small>
              </Spaced.HorizontalSmall>
              <Spaced.HorizontalSmall>
                <Text.Small>Blueprint</Text.Small>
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
