import {
  McpServer,
  WebStandardStreamableHTTPServerTransport,
} from "@modelcontextprotocol/server";
import { toJsonSchema, toStandardJsonSchema } from "@valibot/to-json-schema";
import type { EntrypointOptions } from "@compeer-ai/core/context";
import type { ExposedResult } from "@compeer-ai/core/exposed-result";
import { layerSchemas } from "@compeer-ai/core/exposed-service";
import type { ObjectSchema } from "@compeer-ai/core/object-schema";

type Layer = ((
  input: never,
  context: never,
) => Promise<ExposedResult<unknown, unknown>>) & {
  [layerSchemas]: { input: ObjectSchema; output: ObjectSchema };
};
type ExposedService = Record<string, Layer>;

export function createMcp<S extends Record<string, ExposedService>>(
  name: string,
  services: S,
  ...[options]: EntrypointOptions<S, Request>
) {
  const tools: { name: string; layer: Layer; schema: ObjectSchema }[] = [];
  const names = new Set<string>();
  for (const [serviceName, service] of Object.entries(services)) {
    for (const [layerName, layer] of Object.entries(service)) {
      const name = `${serviceName}.${layerName}`;
      if (!/^[a-zA-Z0-9_.-]{1,128}$/.test(name) || names.has(name)) {
        throw new Error(`Invalid or duplicate MCP tool name: ${name}`);
      }
      const schema = layer[layerSchemas].input;
      names.add(name);
      tools.push({ name, layer, schema });
    }
  }

  async function fetch(request: Request): Promise<Response> {
    const contextRequest = options?.context ? request.clone() : undefined;
    const server = new McpServer({
      name,
      version: "1.0.0",
    });
    for (const { name, layer, schema } of tools) {
      const standardSchema = toStandardJsonSchema(schema);
      const inputSchema = {
        "~standard": {
          ...standardSchema["~standard"],
          validate: function (value: unknown) {
            return { value };
          },
          jsonSchema: {
            ...standardSchema["~standard"].jsonSchema,
            input: function () {
              return toJsonSchema(schema, {
                target: "draft-2020-12",
                typeMode: "input",
                errorMode: "ignore",
              }) as unknown as Record<string, unknown>;
            },
          },
        },
      };
      server.registerTool(name, { inputSchema }, async function (input) {
        try {
          let context: unknown;
          if (contextRequest) {
            context = await options?.context?.(
              contextRequest.clone() as unknown as Request,
            );
          }
          const [value, error] = await layer(input as never, context as never);
          if (error !== null) {
            return {
              isError: true,
              content: [{ type: "text", text: JSON.stringify(error) }],
            };
          }
          return { content: [{ type: "text", text: JSON.stringify(value) }] };
        } catch {
          return {
            isError: true,
            content: [{ type: "text", text: "Internal server error" }],
          };
        }
      });
    }
    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    await server.connect(transport);
    return transport.handleRequest(request);
  }

  return { fetch };
}
