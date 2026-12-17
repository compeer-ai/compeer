import { Button, Header, Padded, Spaced, Text } from "@compeer-ai/ui";

export function Navigation() {
  return (
    <Header.Container>
      <Padded.Small class="flex w-full justify-between">
        <Header.Left>
          <Text.Medium>Compeer</Text.Medium>
        </Header.Left>
        <Header.Right>
          <Spaced.HorizontalMedium>
            <Text.Medium>Hello</Text.Medium>
            <Button.Tight>
              <Text.Medium>Hello World</Text.Medium>
            </Button.Tight>
          </Spaced.HorizontalMedium>
        </Header.Right>
      </Padded.Small>
    </Header.Container>
  );
}
