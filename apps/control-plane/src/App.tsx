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
import { useBreadcrumb } from "./hooks/useBreadcrumb";
import { animate } from "./utilities/animate";
import type { ToastMessage } from "./hooks/toast";

function Layout(props: { children?: JSX.Element }) {
  const location = useLocation();
  const links = useBreadcrumb();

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
