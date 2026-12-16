import { toJsonSchema } from "@valibot/to-json-schema";
import type * as v from "valibot";
import type { ExposedResult } from "./exposedResult";
import { layerSchemas } from "./exposedService";

type Schema = v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>;
type Layer = ((input: never) => Promise<ExposedResult<unknown, unknown>>) & {
  [layerSchemas]: { input: Schema; output: Schema };
};
type ExposedService = Record<string, Layer>;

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

export function createServer(services: Record<string, ExposedService>) {
  const layers: Record<string, Layer> = Object.create(null);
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
      const path = `/${encodeURIComponent(serviceName)}/${encodeURIComponent(name)}`;
      const schemaName = deriveSchemaName(serviceName, name);
      layers[path] = layer;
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
            "500": {
              description: "Internal server error or invalid output",
            },
          },
        },
      };
    }
  }

  const openapi = {
    openapi: "3.1.0",
    info: { title: "Exposed services", version: "1.0.0" },
    paths,
    components: { schemas },
  };

  async function fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path === "/openapi.json") {
      if (request.method !== HttpMethod.GET) {
        return Response.json(
          { error: ErrorMessage.MethodNotAllowed },
          { status: 405, headers: { Allow: HttpMethod.GET } },
        );
      }
      return Response.json(openapi);
    }
    const layer = layers[path];
    if (!layer) {
      return Response.json({ error: ErrorMessage.NotFound }, { status: 404 });
    }
    if (request.method !== HttpMethod.POST) {
      return Response.json(
        { error: ErrorMessage.MethodNotAllowed },
        { status: 405, headers: { Allow: HttpMethod.POST } },
      );
    }

    let input: never;
    try {
      input = (await request.json()) as never;
    } catch {
      return Response.json(
        { error: ErrorMessage.InvalidJson },
        { status: 400 },
      );
    }

    try {
      const [value, error] = await layer(input);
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
  return Bun.serve({ fetch });
}
