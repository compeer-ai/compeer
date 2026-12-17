import { Aside, Box, Spaced } from "@compeer-ai/ui";
import { A, useParams } from "@solidjs/router";
import { Blocks, Box as BoxIcon } from "lucide-solid";
import { decodeParam } from "../decodeParam";
import { exposedServicePath } from "../paths";
import { Show } from "solid-js";

export function ServicesSidebar(props: { variant: "services" | "utilities" }) {
  const params = useParams();
  const basePath = () => params.instance
    ? exposedServicePath(params.instance, params.exposedService)
    : `/${encodeURIComponent(decodeParam(params.service))}`;

  return (
    <Aside.Container
      aria-label="Service navigation"
      class="min-h-screen border-r border-gray-300/20 pl-7 pr-5 py-5"
    >
      <Spaced.VerticalSmall>
        <A
          href={`${basePath()}/services`}
          aria-label="Services"
          aria-current={props.variant === "services" ? "page" : undefined}
          title="Services"
        >
          <Box
            class="rounded-md p-2 hover:bg-gray-300/8"
            classList={{ "bg-gray-300/8": props.variant === "services" }}
          >
            <Blocks size={18} />
          </Box>
        </A>
        <Show when={!params.instance}>
        <A
          href={`${basePath()}/utilities`}
          aria-label="Utilities"
          aria-current={props.variant === "utilities" ? "page" : undefined}
          title="Utilities"
        >
          <Box
            class="rounded-md p-2 hover:bg-gray-300/8"
            classList={{ "bg-gray-300/8": props.variant === "utilities" }}
          >
            <BoxIcon size={18} />
          </Box>
        </A>
        </Show>
      </Spaced.VerticalSmall>
    </Aside.Container>
  );
}
