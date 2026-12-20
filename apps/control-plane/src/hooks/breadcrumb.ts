import { decodeParam } from "../decodeParam";

const labels = new Map([
  ["utilities", "Utilities"],
  ["documentation", "Documentation"],
  ["links", "Links"],
  ["playground", "Playground"],
  ["logs", "Logs"],
  ["tree", "Tree"],
  ["layers", "Layers"],
]);

type Link = { label: string; href: string };

/** Derive navigation from the URL so it stays in sync with router navigation. */
export function breadcrumbLinks(pathname: string): Link[] {
  const segments = pathname.split("/").filter(Boolean);
  if (!segments.length) {
    return [];
  }

  const crumbs: Link[] = [{ label: "Instances", href: "/" }];
  const add = (label: string, href: string) => crumbs.push({ label, href });
  const named = (value: string, href: string) => add(decodeParam(value), href);
  const section = (value: string | undefined, href: string) => {
    const label = value && labels.get(value);
    if (label) {
      add(label, href);
    }
  };

  const [first, second, third] = segments;
  const nested = first === "instances" && second && third === "exposed-services";
  const layerIndex = first === "instances" ? 6 : 1;
  const [layerSegment, layerName, layerSection, layerUtility, layerUtilitySection] = segments.slice(layerIndex);
  if (layerSegment === "layers" && layerName) {
    const serviceBase = `/${segments.slice(0, layerIndex).join("/")}`;
    const layerBase = `${serviceBase}/layers/${layerName}`;
    if (first === "instances") {
      const [, instanceName, , exposedName, , serviceName] = segments;
      named(instanceName, `/instances/${instanceName}/exposed-services`);
      named(exposedName, `/instances/${instanceName}/exposed-services/${exposedName}/services`);
      named(serviceName, `${serviceBase}/layers`);
    } else {
      named(first, `${serviceBase}/layers`);
    }
    add("Layers", `${serviceBase}/layers`);
    named(layerName, `${layerBase}/utilities`);
    if (layerSection !== "layers") {
      section(layerSection, `${layerBase}/${layerSection}`);
    }
    if (layerSection === "utilities" && layerUtility) {
      const base = `${layerBase}/utilities/${layerUtility}`;
      named(layerUtility, `${base}/documentation`);
      if (layerUtilitySection !== "layers") {
        section(layerUtilitySection, `${base}/${layerUtilitySection}`);
      }
    }
    return crumbs;
  }

  if (nested) {
    const [, instanceName, , exposedName, , serviceName, serviceSection, utilityName, utilitySection] = segments;
    const instance = `/instances/${instanceName}/exposed-services`;
    named(instanceName, instance);
    if (!exposedName) {
      return crumbs;
    }
    const exposed = `${instance}/${exposedName}/services`;
    named(exposedName, exposed);
    if (!serviceName) {
      return crumbs;
    }
    const service = `${exposed}/${serviceName}`;
    named(serviceName, serviceSection === "layers" ? service : `${service}/layers`);
    if (serviceSection === "utilities" && utilityName) {
      const utilities = `${service}/utilities`;
      add("Utilities", utilities);
      named(utilityName, utilitySection === "documentation" ? pathname : `${utilities}/${utilityName}/documentation`);
      if (["links", "playground", "logs", "tree"].includes(utilitySection)) {
        section(utilitySection, pathname);
      }
    } else if (serviceSection === "utilities") {
      add("Utilities", pathname);
    } else if (serviceSection) {
      if (serviceSection !== "playground") {
        section(serviceSection, pathname);
      }
    } else {
      add("Layers", pathname);
    }
    return crumbs;
  }

  if (second === "utilities" && third) {
    const [serviceName, , utilityName, utilitySection] = segments;
    const base = `/${serviceName}/utilities`;
    const current = ["links", "playground", "logs", "tree"].includes(utilitySection) ? utilitySection : undefined;
    named(serviceName, `/${serviceName}/layers`);
    add("Utilities", base);
    named(utilityName, current ? `${base}/${utilityName}/documentation` : pathname);
    section(current, pathname);
    return crumbs;
  }
  if (first === "utility" && second) {
    const utilityName = second;
    const utilitySection = third;
    const current = ["links", "playground", "logs", "tree"].includes(utilitySection) ? utilitySection : undefined;
    named(utilityName, current ? `/utility/${utilityName}/documentation` : pathname);
    section(current, pathname);
    return crumbs;
  }
  const serviceName = first;
  const serviceSection = second;
  if (["documentation", "links", "logs", "tree", "layers"].includes(serviceSection)) {
    named(serviceName, serviceSection === "layers" ? `/${serviceName}` : `/${serviceName}/layers`);
    section(serviceSection, pathname);
  } else if (serviceSection === "services" || serviceSection === "utilities") {
    named(serviceName, serviceSection === "services" ? pathname : `/${serviceName}/layers`);
    if (serviceSection === "utilities") {
      add("Utilities", pathname);
    }
  } else if (segments.length === 1) {
    named(serviceName, `${pathname}/layers`);
    add("Layers", pathname);
  }
  return crumbs;
}
