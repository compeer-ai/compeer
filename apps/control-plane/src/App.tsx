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

type Crumb = { label: string; href: string };
type Params = Record<string, string>;
type CrumbBuilder = (params: Params, pathname: string) => Crumb[];

const instances: Crumb = { label: "Instances", href: "/" };
const named = (label: string, href: string): Crumb => ({ label: decodeParam(label), href });
const crumb = (label: string, href: string): Crumb => ({ label, href });

// Each route pattern maps to the breadcrumbs it displays. Parameter values stay
// encoded in links and are decoded only for display.
const breadcrumbRoutes: Record<string, CrumbBuilder> = {};

function registerBreadcrumbs(nested: boolean) {
  const service = nested
    ? "/instances/:instance/exposed-services/:exposedService/services/:service"
    : "/:service";
  const base = (p: Params) => nested
    ? `/instances/${p.instance}/exposed-services/${p.exposedService}/services/${p.service}`
    : `/${p.service}`;
  const parents = (p: Params): Crumb[] => {
    if (!nested) {
      return [instances];
    }
    const instance = `/instances/${p.instance}/exposed-services`;
    return [instances, named(p.instance, instance), named(p.exposedService, `${instance}/${p.exposedService}/services`)];
  };
  const serviceCrumbs = (p: Params) => [...parents(p), named(p.service, `${base(p)}/layers`)];
  const layerCrumbs = (p: Params) => [
    ...serviceCrumbs(p),
    crumb("Layers", `${base(p)}/layers`),
    named(p.layer, `${base(p)}/layers/${p.layer}/utilities`),
  ];

  breadcrumbRoutes[service] = (p, path) => [...serviceCrumbs(p), crumb("Layers", path)];
  breadcrumbRoutes[`${service}/layers`] = (p, path) => [...parents(p), named(p.service, base(p)), crumb("Layers", path)];
  for (const [section, label] of Object.entries({ utilities: "Utilities", documentation: "Documentation", links: "Links", logs: "Logs", tree: "Tree" })) {
    breadcrumbRoutes[`${service}/${section}`] = (p, path) => [...serviceCrumbs(p), crumb(label, path)];
  }
  breadcrumbRoutes[`${service}/layers/:layer`] = (p, path) => [...serviceCrumbs(p), crumb("Layers", `${base(p)}/layers`), named(p.layer, path)];
  for (const [section, label] of Object.entries({ utilities: "Utilities", documentation: "Documentation", links: "Links", playground: "Playground", logs: "Logs", tree: "Tree" })) {
    breadcrumbRoutes[`${service}/layers/:layer/${section}`] = (p, path) => [...layerCrumbs(p), crumb(label, path)];
  }
  for (const layer of [false, true]) {
    const utilityRoute = `${service}${layer ? "/layers/:layer" : ""}/utilities/:utility`;
    for (const [section, label] of Object.entries({ documentation: "Documentation", links: "Links", playground: "Playground", logs: "Logs", tree: "Tree" })) {
      breadcrumbRoutes[`${utilityRoute}/${section}`] = (p, path) => {
        const utilityBase = `${base(p)}${layer ? `/layers/${p.layer}` : ""}/utilities`;
        const parentsForUtility = layer ? layerCrumbs(p) : serviceCrumbs(p);
        const utility = `${utilityBase}/${p.utility}/documentation`;
        return [...parentsForUtility, crumb("Utilities", utilityBase), named(p.utility, section === "documentation" ? path : utility), ...(section === "documentation" ? [] : [crumb(label, path)])];
      };
    }
  }
  if (!nested) {
    breadcrumbRoutes["/:service/services"] = (p, path) => [instances, named(p.service, path)];
  }
}

registerBreadcrumbs(false);
registerBreadcrumbs(true);
breadcrumbRoutes["/"] = () => [];
breadcrumbRoutes["/instances/:instance/exposed-services"] = (p, path) => [instances, named(p.instance, path)];
breadcrumbRoutes["/instances/:instance/exposed-services/:exposedService/services"] = (p, path) => [instances, named(p.instance, `/instances/${p.instance}/exposed-services`), named(p.exposedService, path)];
breadcrumbRoutes["/utility/:utility"] = (p, path) => [instances, named(p.utility, path)];
for (const [section, label] of Object.entries({ documentation: "Documentation", links: "Links", playground: "Playground", logs: "Logs", tree: "Tree" })) {
  breadcrumbRoutes[`/utility/:utility/${section}`] = (p, path) => [instances, named(p.utility, section === "documentation" ? path : `/utility/${p.utility}/documentation`), ...(section === "documentation" ? [] : [crumb(label, path)])];
}

// Prefer literal segments to parameters, just as the router does (e.g. /utility).
const breadcrumbPatterns = Object.entries(breadcrumbRoutes).sort(([a], [b]) => {
  const left = a.split("/");
  const right = b.split("/");
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    const difference = Number(left[i].startsWith(":")) - Number(right[i].startsWith(":"));
    if (difference !== 0) {
      return difference;
    }
  }
  return 0;
});

function breadcrumbLinks(pathname: string): Crumb[] {
  const segments = pathname.split("/").filter(Boolean);
  for (const [pattern, build] of breadcrumbPatterns) {
    const parts = pattern.split("/").filter(Boolean);
    if (parts.length !== segments.length) {
      continue;
    }
    const params: Params = {};
    const matches = parts.every((part, index) => {
      if (part.startsWith(":")) {
        params[part.slice(1)] = segments[index];
        return true;
      }
      return part.toLowerCase() === segments[index].toLowerCase();
    });
    if (matches) {
      return build(params, pathname);
    }
  }
  return [];
}

function Layout(props: { children?: JSX.Element }) {
  const location = useLocation();

  return (
    <div class="min-h-dvh flex flex-col">
      <Header />
      <Breadcrumb links={breadcrumbLinks(location.pathname)} active={location.pathname} />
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
