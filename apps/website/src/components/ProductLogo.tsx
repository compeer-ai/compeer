import { Spaced, Text } from "@compeer-ai/ui";
import { Logo } from "./Logo";

export function ProductLogo(props: { name: string; badgeClass: string; class?: string }) {
  return (
    <Spaced.HorizontalSmall class={["items-center", props.class]}>
      <Logo height={10} />
      <Text.Base class={`inline-flex h-7 items-center justify-center rounded-md px-2 text-sm font-semibold uppercase text-white ${props.badgeClass}`}>
        {props.name}
      </Text.Base>
    </Spaced.HorizontalSmall>
  );
}
