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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseSchemaTopology(value: unknown): SchemaTopology {
  if (!isRecord(value)) {
    return { input: null, output: null };
  }
  const schema: SchemaTopology = {
    input: value.input ?? null,
    output: value.output ?? null,
  };
  if (typeof value.documentation === "string") {
    schema.documentation = value.documentation;
  }
  return schema;
}

function parseRepositoryTopology(value: unknown): RepositoryTopology {
  if (!isRecord(value)) {
    return { methods: [] };
  }
  const repository: RepositoryTopology = {
    methods: Array.isArray(value.methods)
      ? value.methods.filter(function (method): method is string {
          return typeof method === "string";
        })
      : [],
  };
  if (typeof value.documentation === "string") {
    repository.documentation = value.documentation;
  }
  return repository;
}

function parseSchemas(value: unknown): Record<string, SchemaTopology> {
  if (!isRecord(value)) {
    return {};
  }
  const schemas: Record<string, SchemaTopology> = {};
  for (const [name, entry] of Object.entries(value)) {
    schemas[name] = parseSchemaTopology(entry);
  }
  return schemas;
}

function parseRepositories(value: unknown): Record<string, RepositoryTopology> {
  if (!isRecord(value)) {
    return {};
  }
  const repositories: Record<string, RepositoryTopology> = {};
  for (const [name, entry] of Object.entries(value)) {
    repositories[name] = parseRepositoryTopology(entry);
  }
  return repositories;
}

function parseExposedService(value: unknown): ExposedServiceTopology {
  if (!isRecord(value)) {
    return { utilities: {}, repositories: {}, layers: {} };
  }
  const service: ExposedServiceTopology = {
    utilities: parseSchemas(value.utilities),
    repositories: parseRepositories(value.repositories),
    layers: parseSchemas(value.layers),
  };
  if (typeof value.documentation === "string") {
    service.documentation = value.documentation;
  }
  return service;
}

export function parseTopology(value: unknown): Topology | null {
  if (!isRecord(value) || !isRecord(value.exposedServices)) {
    return null;
  }
  const exposedServices: Record<string, ExposedServiceTopology> = {};
  for (const [name, entry] of Object.entries(value.exposedServices)) {
    exposedServices[name] = parseExposedService(entry);
  }
  return { exposedServices };
}

export function topologyUrl(host: string): string {
  const base = new URL(host);
  if (!base.pathname.endsWith("/")) {
    base.pathname += "/";
  }
  return new URL("_topology", base).toString();
}

export async function fetchTopology(host: string): Promise<Topology> {
  const response = await fetch(topologyUrl(host), {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Unable to load topology (${response.status})`);
  }
  const value: unknown = await response.json();
  const topology = parseTopology(value);
  if (!topology) {
    throw new Error("Invalid topology response");
  }
  return topology;
}
