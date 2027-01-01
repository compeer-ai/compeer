import { createMemo, type Accessor } from "solid-js";
import {
  array,
  object,
  optional,
  record,
  safeParse,
  string,
  unknown,
  type InferOutput,
} from "valibot";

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

export type SchemaTopology = InferOutput<typeof schemaTopologySchema>;
export type RepositoryTopology = InferOutput<typeof repositoryTopologySchema>;
export type ExposedServiceTopology = InferOutput<
  typeof exposedServiceTopologySchema
>;
export type Topology = InferOutput<typeof topologySchema>;

export function useTopology({
  host,
}: {
  host: Accessor<string>;
}): Accessor<Topology | null> {
  function topologyUrl(host: string): string {
    const base = new URL(host);
    if (!base.pathname.endsWith("/")) {
      base.pathname += "/";
    }
    return new URL("_topology", base).toString();
  }

  async function fetchTopology(host: string): Promise<Topology> {
    const response = await fetch(topologyUrl(host), {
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
    return fetchTopology(current);
  });
}
