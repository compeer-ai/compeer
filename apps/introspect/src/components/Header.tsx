import { Header as CompeerHeader, Spaced, Text } from "@compeer-ai/ui";
import { Logo } from "./Logo";
import { BookOpen } from "lucide-solid";
import { A } from "@solidjs/router";

export function Header() {
  return (
    <CompeerHeader.Container class="py-6 px-7">
      <CompeerHeader.Left class="flex items-center">
        <A href="/">
          <Logo />
        </A>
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
