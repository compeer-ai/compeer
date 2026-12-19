import { Route, Router, useLocation } from "@solidjs/router";
import { Box, Text, Toast } from "@compeer-ai/ui";
import type { JSX } from "solid-js";
import { Show } from "solid-js";
import { Portal } from "solid-js/web";
import { Header } from "./components/Header";
import { Breadcrumb } from "./components/Breadcrumb";
import { ServicesPage } from "./pages/ServicesPage";
import { UtilitiesPage } from "./pages/UtilitiesPage";
import { UtilityPage } from "./pages/UtilityPage";
import { ServiceViewPage } from "./pages/ServiceViewPage";
import { ExposedServicesPage } from "./pages/ExposedServicesPage";
import { InstancesPage } from "./pages/InstancesPage";
import { LinksPage } from "./pages/LinksPage";
import { LogsPage } from "./pages/LogsPage";
import { PlaygroundPage } from "./pages/PlaygroundPage";
import { TreePage } from "./pages/TreePage";
import { LayersPage } from "./pages/LayersPage";
import { decodeParam } from "./decodeParam";
import { animate } from "./utilities/animate";
import type { ToastMessage } from "./hooks/toast";

function Layout(props: { children?: JSX.Element }) {
  const location = useLocation();
  const links = () => {
    const segments = location.pathname.split("/").filter(Boolean);
    if (segments.length === 0) return [];
    const home = { label: "Instances", href: "/" };
    const layerIndex = segments[0] === "instances" ? 6 : 1;
    if (segments[layerIndex] === "layers" && segments[layerIndex + 1]) {
      const serviceBase = `/${segments.slice(0, layerIndex).join("/")}`;
      const layerBase = `${serviceBase}/layers/${segments[layerIndex + 1]}`;
      const crumbs =
        segments[0] === "instances"
          ? [
              home,
              {
                label: decodeParam(segments[1]),
                href: `/instances/${segments[1]}/exposed-services`,
              },
              {
                label: decodeParam(segments[3]),
                href: `/instances/${segments[1]}/exposed-services/${segments[3]}/services`,
              },
              {
                label: decodeParam(segments[5]),
                href: `${serviceBase}/layers`,
              },
            ]
          : [
              home,
              {
                label: decodeParam(segments[0]),
                href: `${serviceBase}/layers`,
              },
            ];
      crumbs.push({ label: "Layers", href: `${serviceBase}/layers` });
      crumbs.push({
        label: decodeParam(segments[layerIndex + 1]),
        href: `${layerBase}/utilities`,
      });
      const section = segments[layerIndex + 2];
      const utility = segments[layerIndex + 3];
      const labels: Record<string, string> = {
        utilities: "Utilities",
        documentation: "Documentation",
        links: "Links",
        playground: "Playground",
        logs: "Logs",
        tree: "Tree",
      };
      if (section && labels[section])
        crumbs.push({
          label: labels[section],
          href: `${layerBase}/${section}`,
        });
      if (section === "utilities" && utility) {
        const utilityBase = `${layerBase}/utilities/${utility}`;
        crumbs.push({
          label: decodeParam(utility),
          href: `${utilityBase}/documentation`,
        });
        const utilitySection = segments[layerIndex + 4];
        if (utilitySection && labels[utilitySection])
          crumbs.push({
            label: labels[utilitySection],
            href: `${utilityBase}/${utilitySection}`,
          });
      }
      return crumbs;
    }
    if (
      segments[0] === "instances" &&
      segments[1] &&
      segments[2] === "exposed-services"
    ) {
      const instance = `/instances/${segments[1]}/exposed-services`;
      const crumbs = [
        home,
        { label: decodeParam(segments[1]), href: instance },
      ];
      if (!segments[3]) return crumbs;
      const exposed = `${instance}/${segments[3]}/services`;
      crumbs.push({ label: decodeParam(segments[3]), href: exposed });
      if (!segments[5]) return crumbs;
      const service = `${exposed}/${segments[5]}`;
      const utilities = `${service}/utilities`;
      crumbs.push({
        label: decodeParam(segments[5]),
        href: segments[6] === "layers" ? service : `${service}/layers`,
      });
      if (segments[6] === "utilities" && segments[7]) {
        crumbs.push({ label: "Utilities", href: utilities });
        const documentation = `${utilities}/${segments[7]}/documentation`;
        crumbs.push({
          label: decodeParam(segments[7]),
          href:
            segments[8] === "documentation" ? location.pathname : documentation,
        });
        if (
          segments[8] === "links" ||
          segments[8] === "playground" ||
          segments[8] === "logs" ||
          segments[8] === "tree"
        ) {
          crumbs.push({
            label:
              segments[8] === "links"
                ? "Links"
                : segments[8] === "playground"
                  ? "Playground"
                  : segments[8] === "logs"
                    ? "Logs"
                    : "Tree",
            href: location.pathname,
          });
        }
      } else if (segments[6] === "utilities") {
        crumbs.push({ label: "Utilities", href: location.pathname });
      } else if (segments[6]) {
        const labels: Record<string, string> = {
          documentation: "Documentation",
          links: "Links",
          logs: "Logs",
          tree: "Tree",
          layers: "Layers",
        };
        if (labels[segments[6]])
          crumbs.push({ label: labels[segments[6]], href: location.pathname });
      } else if (!segments[6]) {
        crumbs.push({ label: "Layers", href: location.pathname });
      }
      return crumbs;
    }
    if (segments[1] === "utilities" && segments[2]) {
      const basePath = `/${segments[0]}/utilities`;
      const documentationPath = `${basePath}/${segments[2]}/documentation`;
      const section =
        segments[3] === "links"
          ? "Links"
          : segments[3] === "playground"
            ? "Playground"
            : segments[3] === "logs"
              ? "Logs"
              : segments[3] === "tree"
                ? "Tree"
                : undefined;
      return [
        home,
        { label: decodeParam(segments[0]), href: `/${segments[0]}/layers` },
        { label: "Utilities", href: basePath },
        {
          label: decodeParam(segments[2]),
          href: section ? documentationPath : location.pathname,
        },
        ...(section ? [{ label: section, href: location.pathname }] : []),
      ];
    }
    if (segments[0] === "utility" && segments[1]) {
      const section =
        segments[2] === "links"
          ? "Links"
          : segments[2] === "playground"
            ? "Playground"
            : segments[2] === "logs"
              ? "Logs"
              : segments[2] === "tree"
                ? "Tree"
                : undefined;
      const utilityPath = section
        ? `/utility/${segments[1]}/documentation`
        : location.pathname;
      return [
        home,
        { label: decodeParam(segments[1]), href: utilityPath },
        ...(section ? [{ label: section, href: location.pathname }] : []),
      ];
    }
    if (
      ["documentation", "links", "logs", "tree", "layers"].includes(segments[1])
    ) {
      const labels: Record<string, string> = {
        documentation: "Documentation",
        links: "Links",
        logs: "Logs",
        tree: "Tree",
        layers: "Layers",
      };
      return [
        home,
        {
          label: decodeParam(segments[0]),
          href:
            segments[1] === "layers"
              ? `/${segments[0]}`
              : `/${segments[0]}/layers`,
        },
        { label: labels[segments[1]], href: location.pathname },
      ];
    }
    if (segments[1] === "services" || segments[1] === "utilities") {
      const service = {
        label: decodeParam(segments[0]),
        href:
          segments[1] === "services"
            ? location.pathname
            : `/${segments[0]}/layers`,
      };
      return segments[1] === "services"
        ? [home, service]
        : [home, service, { label: "Utilities", href: location.pathname }];
    }
    if (segments.length === 1) {
      return [
        home,
        {
          label: decodeParam(segments[0]),
          href: `${location.pathname}/layers`,
        },
        { label: "Layers", href: location.pathname },
      ];
    }
    return [home];
  };

  return (
    <div class="min-h-dvh flex flex-col">
      <Header />
      <Breadcrumb links={links()} active={location.pathname} />
      {props.children}
    </div>
  );
}

function AppRoutes() {
  return (
    <Router root={Layout}>
      <Route path="/" component={InstancesPage} />
      <Route
        path="/instances/:instance/exposed-services"
        component={ExposedServicesPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services"
        component={ServicesPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service"
        component={LayersPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/utilities"
        component={UtilitiesPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/documentation"
        component={() => <ServiceViewPage variant="documentation" />}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/links"
        component={LinksPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/logs"
        component={LogsPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/tree"
        component={TreePage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/layers"
        component={LayersPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/layers/:layer"
        component={UtilitiesPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/layers/:layer/utilities"
        component={UtilitiesPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/layers/:layer/documentation"
        component={() => <ServiceViewPage variant="documentation" />}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/layers/:layer/links"
        component={LinksPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/layers/:layer/playground"
        component={PlaygroundPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/layers/:layer/logs"
        component={LogsPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/layers/:layer/tree"
        component={TreePage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/layers/:layer/utilities/:utility/documentation"
        component={UtilityPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/layers/:layer/utilities/:utility/links"
        component={LinksPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/layers/:layer/utilities/:utility/playground"
        component={PlaygroundPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/layers/:layer/utilities/:utility/logs"
        component={LogsPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/layers/:layer/utilities/:utility/tree"
        component={TreePage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/utilities/:utility/documentation"
        component={UtilityPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/utilities/:utility/links"
        component={LinksPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/utilities/:utility/playground"
        component={PlaygroundPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/utilities/:utility/logs"
        component={LogsPage}
      />
      <Route
        path="/instances/:instance/exposed-services/:exposedService/services/:service/utilities/:utility/tree"
        component={TreePage}
      />
      <Route path="/:service/services" component={ServicesPage} />
      <Route path="/:service" component={LayersPage} />
      <Route path="/:service/utilities" component={UtilitiesPage} />
      <Route
        path="/:service/documentation"
        component={() => <ServiceViewPage variant="documentation" />}
      />
      <Route path="/:service/links" component={LinksPage} />
      <Route path="/:service/logs" component={LogsPage} />
      <Route path="/:service/tree" component={TreePage} />
      <Route path="/:service/layers" component={LayersPage} />
      <Route path="/:service/layers/:layer" component={UtilitiesPage} />
      <Route
        path="/:service/layers/:layer/utilities"
        component={UtilitiesPage}
      />
      <Route
        path="/:service/layers/:layer/documentation"
        component={() => <ServiceViewPage variant="documentation" />}
      />
      <Route path="/:service/layers/:layer/links" component={LinksPage} />
      <Route
        path="/:service/layers/:layer/playground"
        component={PlaygroundPage}
      />
      <Route path="/:service/layers/:layer/logs" component={LogsPage} />
      <Route path="/:service/layers/:layer/tree" component={TreePage} />
      <Route
        path="/:service/layers/:layer/utilities/:utility/documentation"
        component={UtilityPage}
      />
      <Route
        path="/:service/layers/:layer/utilities/:utility/links"
        component={LinksPage}
      />
      <Route
        path="/:service/layers/:layer/utilities/:utility/playground"
        component={PlaygroundPage}
      />
      <Route
        path="/:service/layers/:layer/utilities/:utility/logs"
        component={LogsPage}
      />
      <Route
        path="/:service/layers/:layer/utilities/:utility/tree"
        component={TreePage}
      />
      <Route
        path="/:service/utilities/:utility/documentation"
        component={UtilityPage}
      />
      <Route
        path="/:service/utilities/:utility/playground"
        component={PlaygroundPage}
      />
      <Route path="/:service/utilities/:utility/links" component={LinksPage} />
      <Route path="/:service/utilities/:utility/logs" component={LogsPage} />
      <Route path="/:service/utilities/:utility/tree" component={TreePage} />
      <Route path="/utility/:utility" component={UtilityPage} />
      <Route path="/utility/:utility/documentation" component={UtilityPage} />
      <Route path="/utility/:utility/playground" component={PlaygroundPage} />
      <Route path="/utility/:utility/links" component={LinksPage} />
      <Route path="/utility/:utility/logs" component={LogsPage} />
      <Route path="/utility/:utility/tree" component={TreePage} />
    </Router>
  );
}

function App() {
  let toastElement: HTMLDivElement | undefined;
  const toastMotion = animate.toast(() => toastElement);

  return (
    <Toast.Container<ToastMessage>
      onEnter={toastMotion.onEnter}
      onExit={toastMotion.onExit}
    >
      {(state) => (
        <>
          <AppRoutes />
          <Show when={state.toast}>
            {(toast) => (
              <Portal>
                <Box
                  ref={toastElement}
                  style={{
                    opacity: 0,
                    transform: "scale(0.98)",
                    filter: "blur(8px)",
                  }}
                  class="fixed bottom-5 right-5 z-50 h-10 px-2 flex items-center justify-center w-fit rounded-md bg-green-800"
                  role="status"
                >
                  <Text.Base>{toast().message}</Text.Base>
                </Box>
              </Portal>
            )}
          </Show>
        </>
      )}
    </Toast.Container>
  );
}

export default App;
