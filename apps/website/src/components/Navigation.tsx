import { Aside } from "./core/Aside";
import { Box } from "./core/Box";
import { Padded } from "./core/Padded";
import { Spaced } from "./core/Spaced";
import { Text } from "./core/Text";
import { Logo } from "./Logo";

export function Navigation() {
  return (
    <Aside.Container class="h-full border-r border-gray-700">
      <Padded.Large>
        <Aside.Top>
          <Spaced.VerticalMedium>
            <Box class="text-left">
              <Logo />
            </Box>
            <Spaced.VerticalSmall>
              <Text.Base class="block hover:text-white transition ease-in-out cursor-pointer">
                Docs
              </Text.Base>
              <Text.Base class="block hover:text-white transition ease-in-out cursor-pointer">
                Products
              </Text.Base>
              <Text.Base class="block hover:text-white transition ease-in-out cursor-pointer">
                Console
              </Text.Base>
            </Spaced.VerticalSmall>
          </Spaced.VerticalMedium>
        </Aside.Top>
      </Padded.Large>
    </Aside.Container>
  );
}
