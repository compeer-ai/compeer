import { Aside, Button, Spaced } from "@compeer-ai/ui";
import { A, useParams } from "@solidjs/router";
import { Blocks, Box as BoxIcon } from "lucide-solid";
import { decodeParam } from "../decodeParam";
import { paths } from "../utilities/paths";
import { Show } from "solid-js";

export function ServicesSidebar(props: { variant: "services" | "utilities" }) {
  const params = useParams();
  const basePath = () => params.instance
    ? paths.exposedServicePath(params.instance, params.exposedService)
    : `/${encodeURIComponent(decodeParam(params.service))}`;

  return (
    <Aside.Container
      aria-label="Service navigation"
      class="border-r border-gray-300/20 pl-7 pr-5 py-5"
    >
      <Spaced.VerticalSmall>
        <Button.Tight
          as={A}
          href={`${basePath()}/services`}
          aria-label="Services"
          aria-current={props.variant === "services" ? "page" : undefined}
          title="Services"
          class="hover:bg-gray-300/10"
          classList={{ "bg-gray-300/10": props.variant === "services" }}
        >
          <Blocks size={18} />
        </Button.Tight>
        <Show when={!params.instance}>
        <Button.Tight
          as={A}
          href={`${basePath()}/utilities`}
          aria-label="Utilities"
          aria-current={props.variant === "utilities" ? "page" : undefined}
          title="Utilities"
          class="hover:bg-gray-300/10"
          classList={{ "bg-gray-300/10": props.variant === "utilities" }}
        >
          <BoxIcon size={18} />
        </Button.Tight>
        </Show>
      </Spaced.VerticalSmall>
    </Aside.Container>
  );
}
