import { Aside, Box, Spaced } from "@compeer-ai/ui";
import { A, useParams } from "@solidjs/router";
import { BookOpen, Box as BoxIcon, FlaskConical, GraphStar, TextSearch } from "lucide-solid";
import { For } from "solid-js";
import { decodeParam } from "../decodeParam";
import { exposedServicePath } from "../paths";

export type ServiceView = "utilities" | "documentation" | "links" | "playground" | "logs";

export function ServiceSidebar(props: { variant: ServiceView }) {
  const params = useParams();
  const basePath = () => params.instance
    ? `${exposedServicePath(params.instance, params.exposedService)}/services/${encodeURIComponent(decodeParam(params.service))}`
    : `/${encodeURIComponent(decodeParam(params.service))}`;
  const items = [
    { view: "utilities", label: "Utilities", icon: BoxIcon },
    { view: "documentation", label: "Documentation", icon: BookOpen },
    { view: "links", label: "Links", icon: GraphStar },
    { view: "playground", label: "Playground", icon: FlaskConical },
    { view: "logs", label: "Logs", icon: TextSearch },
  ] as const;

  return (
    <Aside.Container
      aria-label="Service navigation"
      class="min-h-screen border-r border-gray-300/20 pl-7 pr-5 py-5"
    >
      <Spaced.VerticalSmall>
        <For each={items}>
          {(item) => (
            <A
              href={`${basePath()}/${item.view}`}
              aria-label={item.label}
              title={item.label}
              aria-current={props.variant === item.view ? "page" : undefined}
            >
              <Box
                class="rounded-md p-2 hover:bg-gray-300/8"
                classList={{ "bg-gray-300/8": props.variant === item.view }}
              >
                <item.icon size={18} />
              </Box>
            </A>
          )}
        </For>
      </Spaced.VerticalSmall>
    </Aside.Container>
  );
}
