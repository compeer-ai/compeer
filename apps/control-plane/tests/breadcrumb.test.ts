import { describe, expect, test } from "bun:test";
import { breadcrumbLinks } from "../src/hooks/breadcrumb";

describe("breadcrumbLinks", () => {
  const home = { label: "Instances", href: "/" };

  test("handles the home page and encoded service names", () => {
    expect(breadcrumbLinks("/")).toEqual([]);
    expect(breadcrumbLinks("/my%20service/layers")).toEqual([
      home,
      { label: "my service", href: "/my%20service" },
      { label: "Layers", href: "/my%20service/layers" },
    ]);
  });

  test("links nested layer utility sections through their ancestors", () => {
    const service = "/instances/one/exposed-services/two/services/three";
    const layer = `${service}/layers/four`;
    const utility = `${layer}/utilities/five`;
    expect(breadcrumbLinks(`${utility}/logs`)).toEqual([
      home,
      { label: "one", href: "/instances/one/exposed-services" },
      { label: "two", href: "/instances/one/exposed-services/two/services" },
      { label: "three", href: `${service}/layers` },
      { label: "Layers", href: `${service}/layers` },
      { label: "four", href: `${layer}/utilities` },
      { label: "Utilities", href: `${layer}/utilities` },
      { label: "five", href: `${utility}/documentation` },
      { label: "Logs", href: `${utility}/logs` },
    ]);
  });

  test("links standalone and service utilities to their documentation", () => {
    expect(breadcrumbLinks("/utility/a%2Fb/playground")).toEqual([
      home,
      { label: "a/b", href: "/utility/a%2Fb/documentation" },
      { label: "Playground", href: "/utility/a%2Fb/playground" },
    ]);
    expect(breadcrumbLinks("/service/utilities/tool/links")).toEqual([
      home,
      { label: "service", href: "/service/layers" },
      { label: "Utilities", href: "/service/utilities" },
      { label: "tool", href: "/service/utilities/tool/documentation" },
      { label: "Links", href: "/service/utilities/tool/links" },
    ]);
  });

  test("handles nested service and instance routes", () => {
    const base = "/instances/i/exposed-services/e/services/s";
    expect(breadcrumbLinks(`${base}/utilities/tool/documentation`)).toEqual([
      home,
      { label: "i", href: "/instances/i/exposed-services" },
      { label: "e", href: "/instances/i/exposed-services/e/services" },
      { label: "s", href: `${base}/layers` },
      { label: "Utilities", href: `${base}/utilities` },
      { label: "tool", href: `${base}/utilities/tool/documentation` },
    ]);
  });
});
