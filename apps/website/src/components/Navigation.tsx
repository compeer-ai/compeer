import { Container, Header, Spaced } from "@compeer-ai/ui";
import { A } from "@solidjs/router";
import { Menu } from "lucide-solid";
import { Logo } from "./Logo";

export function Navigation() {
  return (
    <Header.Container class="h-14 flex items-center">
      <Container.Large class="px-7 flex items-center justify-between">
        <Header.Left>
          <A href="/" aria-label="Compeer home">
            <Logo />
          </A>
        </Header.Left>
        <Header.Right>
          <Spaced.HorizontalMedium>
            <Menu size={15} />
          </Spaced.HorizontalMedium>
        </Header.Right>
      </Container.Large>
    </Header.Container>
  );
}
