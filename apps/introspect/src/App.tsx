import { createRouter, useRouteMatches, useLocation } from "@solidjs/router";
import type { RouteDefinition, RouteMatch } from "@solidjs/router";
import { Box, Text, Toast } from "@compeer-ai/ui";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { Portal } from "@solidjs/web";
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

interface Crumb {
  label: string;
  href: string;
}

interface CrumbInfo {
  (match: RouteMatch): Crumb;
}

function fixedInfo(label: string) {
  return {
    crumb(match: RouteMatch) {
      return { label, href: match.path };
    },
  };
}

function derivedInfo(param: string, defaultPage = "") {
  return {
    crumb(match: RouteMatch) {
      return {
        label: decodeParam(match.params[param]),
        href: `${match.path}${defaultPage}`,
      };
    },
  };
}

function Layout(props: { children?: JSX.Element }) {
  const location = useLocation();
  const matches = useRouteMatches();
  function deriveLinks() {
    if (location.pathname === "/" || matches().length === 0) {
      return [];
    }
    const crumbs = [
      { label: "Instances", href: "/" },
      ...matches().flatMap((match) => {
        const crumb = match.route.info?.crumb as CrumbInfo | undefined;
        if (crumb) {
          return [crumb(match)];
        }
        return [];
      }),
    ];
    // Index and documentation routes display their parent's named breadcrumb.
    if (!matches().at(-1)?.route.info?.crumb && crumbs.length > 1) {
      crumbs[crumbs.length - 1].href = location.pathname;
    }
    return crumbs;
  }

  return (
    <div class="min-h-dvh flex flex-col">
      <Header />
      <Breadcrumb links={deriveLinks()} active={location.pathname} />
      {props.children}
    </div>
  );
}

const documentation = () => <ServiceViewPage variant="documentation" />;

const utilityRoutes: RouteDefinition[] = [
  { path: "/documentation", component: UtilityPage },
  { path: "/links", component: LinksPage, info: fixedInfo("Links") },
  { path: "/playground", component: PlaygroundPage, info: fixedInfo("Playground") },
  { path: "/logs", component: LogsPage, info: fixedInfo("Logs") },
  { path: "/tree", component: TreePage, info: fixedInfo("Tree") },
];

function utility(): RouteDefinition {
  return {
    path: "/:utility",
    info: derivedInfo("utility", "/documentation"),
    children: utilityRoutes,
  };
}

const serviceRoutes: RouteDefinition[] = [
  { path: "/", component: LayersPage, info: fixedInfo("Layers") },
  { path: "/documentation", component: documentation, info: fixedInfo("Documentation") },
  { path: "/links", component: LinksPage, info: fixedInfo("Links") },
  { path: "/logs", component: LogsPage, info: fixedInfo("Logs") },
  { path: "/tree", component: TreePage, info: fixedInfo("Tree") },
  {
    path: "/utilities",
    info: fixedInfo("Utilities"),
    children: [{ path: "/", component: UtilitiesPage }, utility()],
  },
  {
    path: "/layers",
    info: fixedInfo("Layers"),
    children: [
      { path: "/", component: LayersPage },
      {
        path: "/:layer",
        info: derivedInfo("layer", "/utilities"),
        children: [
          { path: "/", component: UtilitiesPage },
          { path: "/documentation", component: documentation, info: fixedInfo("Documentation") },
          { path: "/links", component: LinksPage, info: fixedInfo("Links") },
          { path: "/playground", component: PlaygroundPage, info: fixedInfo("Playground") },
          { path: "/logs", component: LogsPage, info: fixedInfo("Logs") },
          { path: "/tree", component: TreePage, info: fixedInfo("Tree") },
          {
            path: "/utilities",
            info: fixedInfo("Utilities"),
            children: [{ path: "/", component: UtilitiesPage }, utility()],
          },
        ],
      },
    ],
  },
];

function service(standalone = false): RouteDefinition {
  return {
    path: "/:service",
    info: derivedInfo("service", "/layers"),
    children: standalone
      ? [...serviceRoutes, { path: "/services", component: ServicesPage }]
      : serviceRoutes,
  };
}

const routes: RouteDefinition[] = [
  { path: "/", component: InstancesPage },
  {
    path: "/instances/:instance/exposed-services",
    info: derivedInfo("instance"),
    children: [
      { path: "/", component: ExposedServicesPage },
      {
        path: "/:exposedService/services",
        info: derivedInfo("exposedService"),
        children: [{ path: "/", component: ServicesPage }, service()],
      },
    ],
  },
  service(true),
  {
    path: "/utility/:utility",
    info: derivedInfo("utility", "/documentation"),
    children: [{ path: "/", component: UtilityPage }, ...utilityRoutes],
  },
];

const Router = createRouter({ routes });

function renderLayout(props: { children?: JSX.Element }) {
  return <Layout>{props.children}</Layout>;
}

function AppRoutes() {
  return <Router>{renderLayout}</Router>;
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
