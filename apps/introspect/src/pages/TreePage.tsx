import { Row, Spaced, Text } from "@compeer-ai/ui";
import { useParams } from "@solidjs/router";
import { ChevronRight, LineDotRightHorizontal } from "@lucide/solid";
import { createMemo, createSignal, For, Show } from "solid-js";
import { decodeParam } from "../decodeParam";
import { paths } from "../utilities/paths";
import { ServiceViewPage } from "./ServiceViewPage";
import { UtilityPage } from "./UtilityPage";

function TreeContent() {
  const params = useParams();
  const [collapsed, setCollapsed] = createSignal<Set<string>>(new Set());
  function toggle(href: string) {
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (next.has(href)) next.delete(href);
      else next.add(href);
      return next;
    });
  }
  const nodes = createMemo(() => {
    const items: { name: string; href: string }[] = [];
    if (params.instance) {
      items.push({
        name: decodeParam(params.instance),
        href: paths.instancePath(params),
      });
    }
    if (params.instance && params.exposedService) {
      items.push({
        name: decodeParam(params.exposedService),
        href: `${paths.exposedServicePath(params)}/services`,
      });
    }
    if (params.service) {
      const base = params.instance
        ? `${paths.exposedServicePath(params)}/services/${encodeURIComponent(decodeParam(params.service))}`
        : `/${encodeURIComponent(decodeParam(params.service))}`;
      items.push({
        name: decodeParam(params.service),
        href: `${base}/layers`,
      });
      if (params.layer) {
        items.push({ name: decodeParam(params.layer), href: `${paths.servicePath(params)}/utilities` });
      }
      if (params.utility) {
        items.push({
          name: decodeParam(params.utility),
          href: `${paths.servicePath(params)}/utilities/${encodeURIComponent(decodeParam(params.utility))}/documentation`,
        });
      }
    } else if (params.utility) {
      items.push({
        name: decodeParam(params.utility),
        href: `/utility/${encodeURIComponent(decodeParam(params.utility))}/documentation`,
      });
    }
    return items;
  });

  return (
    <Spaced.VerticalMedium aria-label="Application hierarchy">
      <For each={nodes()}>
        {(node, index) => (
          <Show
            when={nodes()
              .slice(0, index())
              .every((ancestor) => !collapsed().has(ancestor.href))}
          >
            <Row
              class="items-center"
              style={{ "margin-left": `${index() * 1.5}rem` }}
            >
              <Show
                when={index() < nodes().length - 1}
                fallback={
                  <span
                    class="flex h-6 w-6 shrink-0 items-center justify-center"
                    aria-hidden="true"
                  >
                    <LineDotRightHorizontal size={16} />
                  </span>
                }
              >
                <button
                  type="button"
                  class="flex h-6 w-6 cursor-pointer shrink-0 items-center justify-center rounded-md hover:bg-gray-300/8"
                  aria-label={`${collapsed().has(node.href) ? "Expand" : "Collapse"} ${node.name}`}
                  aria-expanded={collapsed().has(node.href) ? "false" : "true"}
                  onClick={function () { toggle(node.href); }}
                >
                  <span
                    class="flex transition-transform duration-200"
                    style={{
                      transform: collapsed().has(node.href)
                        ? "rotate(0deg)"
                        : "rotate(90deg)",
                    }}
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </span>
                </button>
              </Show>
              <a href={node.href} class="rounded-md px-2 hover:bg-gray-300/8">
                <Text.Base>{node.name}</Text.Base>
              </a>
            </Row>
          </Show>
        )}
      </For>
    </Spaced.VerticalMedium>
  );
}

export function TreePage() {
  const params = useParams();
  return (
    <Show when={params.utility} fallback={
      <ServiceViewPage variant="tree">
        <TreeContent />
      </ServiceViewPage>
    }>
      <UtilityPage variant="tree">
        <TreeContent />
      </UtilityPage>
    </Show>
  );
}
