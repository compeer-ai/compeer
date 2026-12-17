import { Route, Router, useLocation } from "@solidjs/router";
import type { JSX } from "solid-js";
import { Header } from "./components/Header";
import { Breadcrumb } from "./components/Breadcrumb";
import { ServicesPage } from "./pages/ServicesPage";
import { UtilitiesPage } from "./pages/UtilitiesPage";
import { UtilityPage } from "./pages/UtilityPage";
import { ServiceViewPage } from "./pages/ServiceViewPage";
import { ExposedServicesPage } from "./pages/ExposedServices";
import { InstancesPage } from "./pages/InstancesPage";
import { decodeParam } from "./decodeParam";

function Layout(props: { children?: JSX.Element }) {
  const location = useLocation();
  const links = () => {
    const segments = location.pathname.split("/").filter(Boolean);
    if (segments.length === 0) return [];
    const home = { label: "Instances", href: "/" };
    if (segments[0] === "instances" && segments[1] && segments[2] === "exposed-services") {
      const instance = `/instances/${segments[1]}/exposed-services`;
      const crumbs = [home, { label: decodeParam(segments[1]), href: instance }];
      if (!segments[3]) return crumbs;
      const exposed = `${instance}/${segments[3]}/services`;
      crumbs.push({ label: decodeParam(segments[3]), href: exposed });
      if (!segments[5]) return crumbs;
      const service = `${exposed}/${segments[5]}`;
      const utilities = `${service}/utilities`;
      crumbs.push({ label: decodeParam(segments[5]), href: utilities });
      if (segments[6] === "utilities" && segments[7]) {
        crumbs.push({ label: "Utilities", href: utilities });
        const documentation = `${utilities}/${segments[7]}/documentation`;
        crumbs.push({ label: decodeParam(segments[7]), href: segments[8] === "documentation" ? location.pathname : documentation });
        if (segments[8] === "links" || segments[8] === "logs") {
          crumbs.push({ label: segments[8] === "links" ? "Links" : "Logs", href: location.pathname });
        }
      } else if (segments[6] && segments[6] !== "utilities") {
        const labels: Record<string, string> = { documentation: "Documentation", links: "Links", playground: "Playground", logs: "Logs" };
        if (labels[segments[6]]) crumbs.push({ label: labels[segments[6]], href: location.pathname });
      }
      return crumbs;
    }
    if (segments[1] === "utilities" && segments[2]) {
      const basePath = `/${segments[0]}/utilities`;
      const documentationPath = `${basePath}/${segments[2]}/documentation`;
      const section = segments[3] === "links" ? "Links" : segments[3] === "logs" ? "Logs" : undefined;
      return [
        home,
        { label: decodeParam(segments[0]), href: basePath },
        { label: "Utilities", href: basePath },
        {
          label: decodeParam(segments[2]),
          href: section ? documentationPath : location.pathname,
        },
        ...(section
          ? [{ label: section, href: location.pathname }]
          : []),
      ];
    }
    if (segments[0] === "utility" && segments[1]) {
      const section = segments[2] === "links" ? "Links" : segments[2] === "logs" ? "Logs" : undefined;
      const utilityPath = section
        ? `/utility/${segments[1]}/documentation`
        : location.pathname;
      return [
        home,
        { label: decodeParam(segments[1]), href: utilityPath },
        ...(section
          ? [{ label: section, href: location.pathname }]
          : []),
      ];
    }
    if (["documentation", "links", "playground", "logs"].includes(segments[1])) {
      const labels: Record<string, string> = {
        documentation: "Documentation",
        links: "Links",
        playground: "Playground",
        logs: "Logs",
      };
      return [
        home,
        { label: decodeParam(segments[0]), href: `/${segments[0]}/utilities` },
        { label: labels[segments[1]], href: location.pathname },
      ];
    }
    if (segments[1] === "services" || segments[1] === "utilities") {
      const service = {
        label: decodeParam(segments[0]),
        href: segments[1] === "services" ? location.pathname : `/${segments[0]}/utilities`,
      };
      if (segments[1] === "services") return [home, service];
      return [home, service];
    }
    return [home];
  };

  return (
    <>
      <Header />
      <Breadcrumb links={links()} active={location.pathname} />
      {props.children}
    </>
  );
}

function App() {
  return (
    <Router root={Layout}>
      <Route path="/" component={InstancesPage} />
      <Route path="/instances/:instance/exposed-services" component={ExposedServicesPage} />
      <Route path="/instances/:instance/exposed-services/:exposedService/services" component={ServicesPage} />
      <Route path="/instances/:instance/exposed-services/:exposedService/services/:service/utilities" component={UtilitiesPage} />
      <Route path="/instances/:instance/exposed-services/:exposedService/services/:service/documentation" component={() => <ServiceViewPage variant="documentation" />} />
      <Route path="/instances/:instance/exposed-services/:exposedService/services/:service/links" component={() => <ServiceViewPage variant="links" />} />
      <Route path="/instances/:instance/exposed-services/:exposedService/services/:service/playground" component={() => <ServiceViewPage variant="playground" />} />
      <Route path="/instances/:instance/exposed-services/:exposedService/services/:service/logs" component={() => <ServiceViewPage variant="logs" />} />
      <Route path="/instances/:instance/exposed-services/:exposedService/services/:service/utilities/:utility/documentation" component={UtilityPage} />
      <Route path="/instances/:instance/exposed-services/:exposedService/services/:service/utilities/:utility/links" component={() => <UtilityPage variant="links" />} />
      <Route path="/instances/:instance/exposed-services/:exposedService/services/:service/utilities/:utility/logs" component={() => <UtilityPage variant="logs" />} />
      <Route path="/:service/services" component={ServicesPage} />
      <Route path="/:service/utilities" component={UtilitiesPage} />
      <Route path="/:service/documentation" component={() => <ServiceViewPage variant="documentation" />} />
      <Route path="/:service/links" component={() => <ServiceViewPage variant="links" />} />
      <Route path="/:service/playground" component={() => <ServiceViewPage variant="playground" />} />
      <Route path="/:service/logs" component={() => <ServiceViewPage variant="logs" />} />
      <Route path="/:service/utilities/:utility/documentation" component={UtilityPage} />
      <Route
        path="/:service/utilities/:utility/links"
        component={() => <UtilityPage variant="links" />}
      />
      <Route
        path="/:service/utilities/:utility/logs"
        component={() => <UtilityPage variant="logs" />}
      />
      <Route path="/utility/:utility" component={UtilityPage} />
      <Route path="/utility/:utility/documentation" component={UtilityPage} />
      <Route
        path="/utility/:utility/links"
        component={() => <UtilityPage variant="links" />}
      />
      <Route
        path="/utility/:utility/logs"
        component={() => <UtilityPage variant="logs" />}
      />
    </Router>
  );
}

export default App;
