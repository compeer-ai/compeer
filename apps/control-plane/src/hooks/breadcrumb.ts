import { decodeParam } from "../decodeParam";

const labels: Record<string, string> = {
  utilities: "Utilities",
  documentation: "Documentation",
  links: "Links",
  playground: "Playground",
  logs: "Logs",
  tree: "Tree",
  layers: "Layers",
};

type Link = { label: string; href: string };

/** Derive navigation from the URL so it stays in sync with router navigation. */
export function breadcrumbLinks(pathname: string): Link[] {
  const segments = pathname.split("/").filter(Boolean);
  if (!segments.length) return [];

  const crumbs: Link[] = [{ label: "Instances", href: "/" }];
  const add = (label: string, href: string) => crumbs.push({ label, href });
  const named = (value: string, href: string) => add(decodeParam(value), href);
  const section = (value: string | undefined, href: string) => {
    if (value && labels[value]) add(labels[value], href);
  };

  const nested = segments[0] === "instances" && segments[1] && segments[2] === "exposed-services";
  const layerIndex = segments[0] === "instances" ? 6 : 1;
  if (segments[layerIndex] === "layers" && segments[layerIndex + 1]) {
    const serviceBase = `/${segments.slice(0, layerIndex).join("/")}`;
    const layerBase = `${serviceBase}/layers/${segments[layerIndex + 1]}`;
    if (segments[0] === "instances") {
      named(segments[1], `/instances/${segments[1]}/exposed-services`);
      named(segments[3], `/instances/${segments[1]}/exposed-services/${segments[3]}/services`);
      named(segments[5], `${serviceBase}/layers`);
    } else named(segments[0], `${serviceBase}/layers`);
    add("Layers", `${serviceBase}/layers`);
    named(segments[layerIndex + 1], `${layerBase}/utilities`);
    const current = segments[layerIndex + 2];
    if (current !== "layers") section(current, `${layerBase}/${current}`);
    const utility = segments[layerIndex + 3];
    if (current === "utilities" && utility) {
      const base = `${layerBase}/utilities/${utility}`;
      named(utility, `${base}/documentation`);
      const utilitySection = segments[layerIndex + 4];
      if (utilitySection !== "layers") section(utilitySection, `${base}/${utilitySection}`);
    }
    return crumbs;
  }

  if (nested) {
    const instance = `/instances/${segments[1]}/exposed-services`;
    named(segments[1], instance);
    if (!segments[3]) return crumbs;
    const exposed = `${instance}/${segments[3]}/services`;
    named(segments[3], exposed);
    if (!segments[5]) return crumbs;
    const service = `${exposed}/${segments[5]}`;
    named(segments[5], segments[6] === "layers" ? service : `${service}/layers`);
    if (segments[6] === "utilities" && segments[7]) {
      const utilities = `${service}/utilities`;
      add("Utilities", utilities);
      named(segments[7], segments[8] === "documentation" ? pathname : `${utilities}/${segments[7]}/documentation`);
      if (["links", "playground", "logs", "tree"].includes(segments[8])) section(segments[8], pathname);
    } else if (segments[6] === "utilities") add("Utilities", pathname);
    else if (segments[6]) {
      if (segments[6] !== "playground") section(segments[6], pathname);
    } else add("Layers", pathname);
    return crumbs;
  }

  if (segments[1] === "utilities" && segments[2]) {
    const base = `/${segments[0]}/utilities`;
    const current = ["links", "playground", "logs", "tree"].includes(segments[3]) ? segments[3] : undefined;
    named(segments[0], `/${segments[0]}/layers`);
    add("Utilities", base);
    named(segments[2], current ? `${base}/${segments[2]}/documentation` : pathname);
    section(current, pathname);
    return crumbs;
  }
  if (segments[0] === "utility" && segments[1]) {
    const current = ["links", "playground", "logs", "tree"].includes(segments[2]) ? segments[2] : undefined;
    named(segments[1], current ? `/utility/${segments[1]}/documentation` : pathname);
    section(current, pathname);
    return crumbs;
  }
  if (["documentation", "links", "logs", "tree", "layers"].includes(segments[1])) {
    named(segments[0], segments[1] === "layers" ? `/${segments[0]}` : `/${segments[0]}/layers`);
    section(segments[1], pathname);
  } else if (segments[1] === "services" || segments[1] === "utilities") {
    named(segments[0], segments[1] === "services" ? pathname : `/${segments[0]}/layers`);
    if (segments[1] === "utilities") add("Utilities", pathname);
  } else if (segments.length === 1) {
    named(segments[0], `${pathname}/layers`);
    add("Layers", pathname);
  }
  return crumbs;
}
