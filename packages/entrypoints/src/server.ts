import { toJsonSchema } from "@valibot/to-json-schema";
import type * as v from "valibot";
import type { EntrypointOptions } from "@compeer-ai/core/context";
import {
  documentation as _documentation,
  type Documented,
} from "@compeer-ai/core/documentation";
import {
  exposedResult,
  type ExposedResult,
} from "@compeer-ai/core/exposed-result";
import {
  layerSchemas,
  serviceDependencies,
} from "@compeer-ai/core/exposed-service";
import { utilitySchemas } from "@compeer-ai/core/utility";
import { buildCLI } from "./cli";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;
type Layer = ((
  input: never,
  context: never,
) => Promise<ExposedResult<unknown, unknown>>) &
  Documented & {
    [layerSchemas]: { input: Schema; output: Schema };
  };
type ExposedService = Record<string, Layer> &
  Documented & {
    [serviceDependencies]?: {
      utilities: Record<string, unknown>;
      repositories: Record<string, unknown>;
    };
  };
type SchemaTopology = {
  input: unknown;
  output: unknown;
  documentation: string | undefined;
};
type RepositoryTopology = {
  methods: string[];
  documentation: string | undefined;
};
type ServiceTopology = {
  documentation: string | undefined;
  utilities: Record<string, SchemaTopology>;
  repositories: Record<string, RepositoryTopology>;
  layers: Record<string, SchemaTopology>;
};

const HttpMethod = {
  GET: "GET",
  POST: "POST",
} as const;

const ErrorMessage = {
  MethodNotAllowed: "Method not allowed",
  NotFound: "Not found",
  InvalidJson: "Invalid JSON",
  InternalServerError: "Internal server error",
} as const;

function buildLayerPath(serviceName: string, layerName: string) {
  return `/${encodeURIComponent(serviceName)}/${encodeURIComponent(layerName)}`;
}

function buildOpenApi(services: Record<string, ExposedService>) {
  const paths: Record<string, unknown> = {};
  const schemas: Record<string, unknown> = {};
  const schemaNames = new Set<string>();

  function deriveSchemaName(serviceName: string, layerName: string) {
    function deriveSchemaBaseName() {
      return (
        [serviceName, layerName]
          .map((value) =>
            value
              .replace(/[^a-zA-Z0-9]+(.)?/g, (_, next: string = "") =>
                next.toUpperCase(),
              )
              .replace(/^./, (first) => first.toUpperCase()),
          )
          .join("") || "Layer"
      );
    }
    const base = deriveSchemaBaseName();
    let name = base;
    let suffix = 2;
    while (schemaNames.has(name)) {
      name = `${base}${suffix++}`;
    }
    schemaNames.add(name);
    return name;
  }

  function deriveSchema(
    schema: Schema,
    name: string,
    typeMode: "input" | "output",
  ) {
    const converted = toJsonSchema(schema, {
      target: "draft-2020-12",
      typeMode,
      errorMode: "ignore",
    });
    function rewriteReferences(value: unknown): unknown {
      if (Array.isArray(value)) {
        return value.map(rewriteReferences);
      }
      if (value === null || typeof value !== "object") {
        return value;
      }
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [
          key,
          key === "$ref" &&
          typeof item === "string" &&
          (item === "#" || item.startsWith("#/"))
            ? `#/components/schemas/${name}${item.slice(1)}`
            : rewriteReferences(item),
        ]),
      );
    }
    schemas[name] = rewriteReferences(converted);
    return { $ref: `#/components/schemas/${name}` };
  }

  for (const [serviceName, service] of Object.entries(services)) {
    for (const [name, layer] of Object.entries(service)) {
      const path = buildLayerPath(serviceName, name);
      const schemaName = deriveSchemaName(serviceName, name);
      paths[path] = {
        post: {
          tags: [serviceName],
          summary: `${serviceName}.${name}`,
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: deriveSchema(
                  layer[layerSchemas].input,
                  `${schemaName}Input`,
                  "input",
                ),
              },
            },
          },
          responses: {
            "200": {
              description: "Successful response",
              content: {
                "application/json": {
                  schema: deriveSchema(
                    layer[layerSchemas].output,
                    `${schemaName}Output`,
                    "output",
                  ),
                },
              },
            },
            "400": { description: "Invalid request or input" },
            "500": { description: "Internal server error or invalid output" },
          },
        },
      };
    }
  }
  return {
    openapi: "3.1.0",
    info: { title: "Exposed services", version: "1.0.0" },
    paths,
    components: { schemas },
  };
}

function buildTopology(services: Record<string, ExposedService>) {
  const topology: { exposedServices: Record<string, ServiceTopology> } = {
    exposedServices: Object.create(null),
  };
  for (const [serviceName, service] of Object.entries(services)) {
    const dependencies = service[serviceDependencies];
    const utilities: Record<string, SchemaTopology> = Object.create(null);
    for (const [name, utility] of Object.entries(
      dependencies?.utilities ?? {},
    )) {
      const documentedUtility = utility as
        | (Documented & {
            [utilitySchemas]?: { input: Schema; output?: Schema };
          })
        | null
        | undefined;
      const metadata = documentedUtility?.[utilitySchemas];
      function convertUtilitySchema(
        schema: Schema | undefined,
        typeMode: "input" | "output",
      ) {
        if (schema) {
          return toJsonSchema(schema, {
            target: "draft-2020-12",
            typeMode,
            errorMode: "ignore",
          });
        }
        return null;
      }
      const input = convertUtilitySchema(metadata?.input, "input");
      const output = convertUtilitySchema(metadata?.output, "output");
      utilities[name] = {
        input,
        output,
        documentation: documentedUtility?.[_documentation],
      };
    }
    const repositories: Record<string, RepositoryTopology> =
      Object.create(null);
    for (const [name, repository] of Object.entries(
      dependencies?.repositories ?? {},
    )) {
      let methods: string[] = [];
      if (
        repository !== null &&
        (typeof repository === "object" || typeof repository === "function")
      ) {
        methods = Object.keys(repository).filter(function (key) {
          return (
            typeof (repository as Record<string, unknown>)[key] === "function"
          );
        });
      }
      repositories[name] = {
        methods,
        documentation: (repository as Documented | null | undefined)?.[
          _documentation
        ],
      };
    }
    const serviceTopology: ServiceTopology = {
      documentation: service[_documentation],
      utilities,
      repositories,
      layers: Object.create(null),
    };
    topology.exposedServices[serviceName] = serviceTopology;
    for (const [name, layer] of Object.entries(service)) {
      serviceTopology.layers[name] = {
        documentation: layer[_documentation],
        input: toJsonSchema(layer[layerSchemas].input, {
          target: "draft-2020-12",
          typeMode: "input",
          errorMode: "ignore",
        }),
        output: toJsonSchema(layer[layerSchemas].output, {
          target: "draft-2020-12",
          typeMode: "output",
          errorMode: "ignore",
        }),
      };
    }
  }
  return topology;
}

async function handleLayerRequest(
  request: Request,
  layer: Layer,
  createRequestContext?: (request: Request) => unknown | Promise<unknown>,
): Promise<Response> {
  let input: never;
  try {
    const inputRequest = createRequestContext ? request.clone() : request;
    input = (await inputRequest.json()) as never;
  } catch {
    return Response.json({ error: ErrorMessage.InvalidJson }, { status: 400 });
  }
  try {
    let context: unknown;
    if (createRequestContext) {
      context = await createRequestContext(request);
    }
    const [value, error] = await layer(input, context as never);
    if (error !== null) {
      return Response.json({ error: error.error }, { status: error.status });
    }
    return Response.json(value);
  } catch {
    return Response.json(
      { error: ErrorMessage.InternalServerError },
      { status: 500 },
    );
  }
}

export function createServer<S extends Record<string, ExposedService>>(
  services: S,
  ...[options]: EntrypointOptions<S, Request>
) {
  const topology = buildTopology(services);
  const openapi = buildOpenApi(services);
  const endpoints = new Map<
    string,
    Map<string, (request: Request) => Response | Promise<Response>>
  >();

  function registerEndpoint(
    path: string,
    method: string,
    handler: (request: Request) => Response | Promise<Response>,
  ) {
    let methods = endpoints.get(path);
    if (!methods) {
      methods = new Map();
      endpoints.set(path, methods);
    }
    methods.set(method, handler);
  }

  registerEndpoint("/_alive", HttpMethod.GET, function () {
    return new Response(null, { status: 200 });
  });
  registerEndpoint("/openapi.json", HttpMethod.GET, () =>
    Response.json(openapi),
  );
  registerEndpoint("/topology", HttpMethod.GET, () => Response.json(topology));
  for (const [serviceName, service] of Object.entries(services)) {
    for (const [name, layer] of Object.entries(service)) {
      registerEndpoint(
        buildLayerPath(serviceName, name),
        HttpMethod.POST,
        function (request) {
          return handleLayerRequest(request, layer, options?.context);
        },
      );
    }
  }

  async function fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    const methods = endpoints.get(path);
    if (!methods) {
      return Response.json({ error: ErrorMessage.NotFound }, { status: 404 });
    }
    const handler = methods.get(request.method);
    if (!handler) {
      return Response.json(
        { error: ErrorMessage.MethodNotAllowed },
        {
          status: 405,
          headers: { Allow: Array.from(methods.keys()).join(", ") },
        },
      );
    }
    return handler(request);
  }
  function createServerCLI(endpoint: string) {
    const baseUrl = new URL(endpoint);
    if (!baseUrl.pathname.endsWith("/")) {
      baseUrl.pathname += "/";
    }
    return buildCLI(
      services,
      async function (serviceName, layerName, _layer, input) {
        const response = await globalThis.fetch(
          new Request(
            new URL(
              buildLayerPath(serviceName, layerName).slice(1),
              baseUrl,
            ).toString(),
            {
              method: HttpMethod.POST,
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(input),
            },
          ),
        );
        const body: unknown = await response.json();
        if (!response.ok) {
          return exposedResult.errorWithStatus(response.status)(
            (body as { error: unknown }).error,
          );
        }
        return exposedResult.ok(body);
      },
    );
  }

  return {
    fetch,
    createServerCLI,
  };
}
