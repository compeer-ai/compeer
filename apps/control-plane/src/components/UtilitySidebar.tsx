import { Aside, Button, Spaced } from "@compeer-ai/ui";
import { A, useParams } from "@solidjs/router";
import { BookOpen, DiagramFlowVertical, FlaskConical, GraphStar, TextSearch } from "lucide-solid";
import { decodeParam } from "../decodeParam";
import { exposedServicePath } from "../paths";

export function UtilitySidebar(props: {
  variant: "documentation" | "links" | "playground" | "logs" | "tree";
}) {
  const params = useParams();
  const basePath = () => {
    const utility = encodeURIComponent(decodeParam(params.utility));
    if (params.instance) {
      return `${exposedServicePath(params.instance, params.exposedService)}/services/${encodeURIComponent(decodeParam(params.service))}/utilities/${utility}`;
    }
    return params.service
      ? `/${encodeURIComponent(decodeParam(params.service))}/utilities/${utility}`
      : `/utility/${utility}`;
  };

  return (
    <Aside.Container
      aria-label="Utility navigation"
      class="border-r border-gray-300/20 pl-7 pr-5 py-5"
    >
      <Spaced.VerticalSmall class="sticky top-0 max-h-dvh overflow-y-auto py-5 -my-5">
        <Button.Tight
          as={A}
          href={`${basePath()}/documentation`}
          aria-label="Documentation"
          title="Documentation"
          aria-current={props.variant === "documentation" ? "page" : undefined}
          class="hover:bg-gray-300/10"
          classList={{ "bg-gray-300/10": props.variant === "documentation" }}
        >
          <BookOpen size={18} />
        </Button.Tight>
        <Button.Tight
          as={A}
          href={`${basePath()}/links`}
          aria-label="Links"
          title="Links"
          aria-current={props.variant === "links" ? "page" : undefined}
          class="hover:bg-gray-300/10"
          classList={{ "bg-gray-300/10": props.variant === "links" }}
        >
          <GraphStar size={18} />
        </Button.Tight>
        <Button.Tight as={A} href={`${basePath()}/playground`} aria-label="Playground" title="Playground"
          aria-current={props.variant === "playground" ? "page" : undefined}
          class="hover:bg-gray-300/10" classList={{ "bg-gray-300/10": props.variant === "playground" }}>
          <FlaskConical size={18} />
        </Button.Tight>
        <Button.Tight
          as={A}
          href={`${basePath()}/logs`}
          aria-label="Logs"
          title="Logs"
          aria-current={props.variant === "logs" ? "page" : undefined}
          class="hover:bg-gray-300/10"
          classList={{ "bg-gray-300/10": props.variant === "logs" }}
        >
          <TextSearch size={18} />
        </Button.Tight>
        <Button.Tight as={A} href={`${basePath()}/tree`} aria-label="Tree" title="Tree"
          aria-current={props.variant === "tree" ? "page" : undefined}
          class="hover:bg-gray-300/10" classList={{ "bg-gray-300/10": props.variant === "tree" }}>
          <DiagramFlowVertical size={18} />
        </Button.Tight>
      </Spaced.VerticalSmall>
    </Aside.Container>
  );
}
