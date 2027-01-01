import { createMemo, type Accessor } from "solid-js";
import {
  array,
  object,
  optional,
  record,
  safeParse,
  string,
  unknown,
} from "valibot";

export interface SchemaTopology {
  input: unknown;
  output: unknown;
  documentation?: string;
}

export interface RepositoryTopology {
  methods: string[];
  documentation?: string;
}

export interface ExposedServiceTopology {
  documentation?: string;
  utilities: Record<string, SchemaTopology>;
  repositories: Record<string, RepositoryTopology>;
  layers: Record<string, SchemaTopology>;
}

export interface Topology {
  exposedServices: Record<string, ExposedServiceTopology>;
}

export function useTopology({
  host,
}: {
  host: Accessor<string>;
}): Accessor<Topology | null> {
  const schemaTopologySchema = object({
    input: unknown(),
    output: unknown(),
    documentation: optional(string()),
  });
  const repositoryTopologySchema = object({
    methods: array(string()),
    documentation: optional(string()),
  });
  const exposedServiceTopologySchema = object({
    documentation: optional(string()),
    utilities: record(string(), schemaTopologySchema),
    repositories: record(string(), repositoryTopologySchema),
    layers: record(string(), schemaTopologySchema),
  });
  const topologySchema = object({
    exposedServices: record(string(), exposedServiceTopologySchema),
  });

  function topologyUrl({ host }: { host: string }): string {
    const base = new URL(host);
    if (!base.pathname.endsWith("/")) {
      base.pathname += "/";
    }
    return new URL("_topology", base).toString();
  }

  async function fetchTopology({ host }: { host: string }): Promise<Topology> {
    const response = await fetch(topologyUrl({ host }), {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new Error(`Unable to load topology (${response.status})`);
    }
    const value: unknown = await response.json();
    const parsed = safeParse(topologySchema, value);
    if (!parsed.success) {
      throw new Error("Invalid topology response");
    }
    return parsed.output;
  }

  return createMemo<Topology | null>(function () {
    const current = host();
    if (!current.length) {
      return null;
    }
    return fetchTopology({ host: current });
  });
}
