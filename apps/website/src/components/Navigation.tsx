import { Button } from "./core/Button";
import { Header } from "./core/Header";
import { Padded } from "./core/Padded";
import { Spaced } from "./core/Spaced";
import { Text } from "./core/Text";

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
