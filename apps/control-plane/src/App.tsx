import { Router, useCurrentMatches, useLocation } from "@solidjs/router";
import type { RouteDefinition, RouteMatch } from "@solidjs/router";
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
type CrumbInfo = (match: RouteMatch) => Crumb;

function section(label: string) {
  return {
    crumb(match: RouteMatch) {
      return { label, href: match.path };
    },
  };
}

function named(param: string, defaultPage = "") {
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
  const matches = useCurrentMatches();
  const links = () => {
    if (location.pathname === "/" || matches().length === 0) {
      return [];
    }
    const crumbs = [
      { label: "Instances", href: "/" },
      ...matches().flatMap((match) => {
        const crumb = match.route.info?.crumb as CrumbInfo | undefined;
        return crumb ? [crumb(match)] : [];
      }),
    ];
    // Index and documentation routes display their parent's named breadcrumb.
    if (!matches().at(-1)?.route.info?.crumb && crumbs.length > 1) {
      crumbs[crumbs.length - 1].href = location.pathname;
    }
    return crumbs;
  };

  return (
    <div class="min-h-dvh flex flex-col">
      <Header />
      <Breadcrumb links={links()} active={location.pathname} />
      {props.children}
    </div>
  );
}

const documentation = () => <ServiceViewPage variant="documentation" />;

const utilityRoutes: RouteDefinition[] = [
  { path: "/documentation", component: UtilityPage },
  { path: "/links", component: LinksPage, info: section("Links") },
  { path: "/playground", component: PlaygroundPage, info: section("Playground") },
  { path: "/logs", component: LogsPage, info: section("Logs") },
  { path: "/tree", component: TreePage, info: section("Tree") },
];

const utility = (): RouteDefinition => ({
  path: "/:utility",
  info: named("utility", "/documentation"),
  children: utilityRoutes,
});

const serviceRoutes: RouteDefinition[] = [
  { path: "/", component: LayersPage, info: section("Layers") },
  { path: "/documentation", component: documentation, info: section("Documentation") },
  { path: "/links", component: LinksPage, info: section("Links") },
  { path: "/logs", component: LogsPage, info: section("Logs") },
  { path: "/tree", component: TreePage, info: section("Tree") },
  {
    path: "/utilities",
    info: section("Utilities"),
    children: [{ path: "/", component: UtilitiesPage }, utility()],
  },
  {
    path: "/layers",
    info: section("Layers"),
    children: [
      { path: "/", component: LayersPage },
      {
        path: "/:layer",
        info: named("layer", "/utilities"),
        children: [
          { path: "/", component: UtilitiesPage },
          { path: "/documentation", component: documentation, info: section("Documentation") },
          { path: "/links", component: LinksPage, info: section("Links") },
          { path: "/playground", component: PlaygroundPage, info: section("Playground") },
          { path: "/logs", component: LogsPage, info: section("Logs") },
          { path: "/tree", component: TreePage, info: section("Tree") },
          {
            path: "/utilities",
            info: section("Utilities"),
            children: [{ path: "/", component: UtilitiesPage }, utility()],
          },
        ],
      },
    ],
  },
];

const service = (standalone = false): RouteDefinition => ({
  path: "/:service",
  info: named("service", "/layers"),
  children: standalone
    ? [...serviceRoutes, { path: "/services", component: ServicesPage }]
    : serviceRoutes,
});

const routes: RouteDefinition[] = [
  { path: "/", component: InstancesPage },
  {
    path: "/instances/:instance/exposed-services",
    info: named("instance"),
    children: [
      { path: "/", component: ExposedServicesPage },
      {
        path: "/:exposedService/services",
        info: named("exposedService"),
        children: [{ path: "/", component: ServicesPage }, service()],
      },
    ],
  },
  service(true),
  {
    path: "/utility/:utility",
    info: named("utility", "/documentation"),
    children: [{ path: "/", component: UtilityPage }, ...utilityRoutes],
  },
];

function AppRoutes() {
  return <Router root={Layout}>{routes}</Router>;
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
