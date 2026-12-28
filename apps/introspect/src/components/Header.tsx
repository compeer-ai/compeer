import { Header as CompeerHeader, Spaced, Text } from "@compeer-ai/ui";
import { Logo } from "./Logo";
import { BookOpen } from "@lucide/solid";

export function Header() {
  return (
    <CompeerHeader.Container class="py-6 px-7">
      <CompeerHeader.Left class="flex items-center">
        <a href="/">
          <Logo />
        </a>
      </CompeerHeader.Left>
      <CompeerHeader.Right>
        <Spaced.HorizontalSmall class="flex items-center">
          <BookOpen size={15} />
          <Text.Small>Documentation</Text.Small>
        </Spaced.HorizontalSmall>
      </CompeerHeader.Right>
    </CompeerHeader.Container>
  );
}
