import { Aside, Button, Spaced } from "@compeer-ai/ui";
import { useParams } from "@solidjs/router";
import {
  BookOpen,
  Box as BoxIcon,
  DiagramFlowVertical,
  FlaskConical,
  GraphStar,
  Layers2,
} from "@lucide/solid";
import { For } from "solid-js";
import { usePaths } from "../hooks/usePaths";

export type ServiceView =
  "utilities" | "documentation" | "links" | "playground" | "tree" | "layers";

export function ServiceSidebar(props: { variant: ServiceView }) {
  const paths = usePaths();
  const params = useParams();
  const basePath = () => paths.servicePath(params);
  const items = () =>
    [
      ...(!params.layer
        ? [{ view: "layers", label: "Layers", icon: Layers2 } as const]
        : []),
      { view: "utilities", label: "Utilities", icon: BoxIcon },
      { view: "documentation", label: "Documentation", icon: BookOpen },
      { view: "links", label: "Links", icon: GraphStar },
      ...(params.layer
        ? [
            {
              view: "playground",
              label: "Playground",
              icon: FlaskConical,
            } as const,
          ]
        : []),
      { view: "tree", label: "Tree", icon: DiagramFlowVertical },
    ] as const;

  return (
    <Aside.Container
      aria-label="Service navigation"
      class="border-r border-gray-300/20 pl-7 pr-5 py-5"
    >
      <Spaced.VerticalSmall class="sticky top-0 max-h-dvh overflow-y-auto py-5 -my-5">
        <For each={items()}>
          {(item) => (
            <Button.Tight
              as="a"
              href={`${basePath()}/${item.view}`}
              aria-label={item.label}
              title={item.label}
              aria-current={props.variant === item.view ? "page" : undefined}
              class={[
                "hover:bg-gray-300/10",
                { "bg-gray-300/10": props.variant === item.view },
              ]}
            >
              <item.icon size={18} />
            </Button.Tight>
          )}
        </For>
      </Spaced.VerticalSmall>
    </Aside.Container>
  );
}
