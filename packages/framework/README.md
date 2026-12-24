# @compeer-ai/framework

To install dependencies:

```bash
bun install
```

Run the example:

```bash
bun run example.ts
```

The example defines a service with a Valibot schema and handles its result tuple.
It demonstrates a successful greeting, a validation error, and a handler error.

## Loggers

Define loggers using `logger.info`, `logger.warning`, or `logger.error` with a
Valibot input schema. Loggers are grouped by level in the returned collection.
Inputs are validated and
transformed before the handler runs; invalid inputs throw a Valibot error. The
handler's return value (including a promise) is returned to the caller, and its
level is available on the logger function.

```ts
const loggers = createLoggers()(function ({ logger }) {
  return {
    request: logger.info({ input: v.string() })(function (message) {
      console.log(message);
    }),
  };
});

loggers.info.request("Received request");
console.log(loggers.info.request.level); // "info"
```

Pass `{ loggers }` to `createService` or `createExposedService`, or include it
alongside `db` and `table` in `createRepository`. Layers receive loggers in their
second argument, and repository queries receive them alongside `db` and `table`.
They are also available to the service or repository definition callback. For a
utility, pass `{ loggers }` as the second argument to `createUtility`; its handler
receives them in its helpers argument. All dependencies are optional.

## Server

Pass exposed services to `createServer` to obtain a runtime-independent Fetch
handler. For example, to serve it with Bun:

```ts
const server = Bun.serve(createServer({ greetService, healthService }));
```

In another terminal, try:

```bash
curl -X POST http://localhost:3000/greetService/greet \
  -H 'Content-Type: application/json' -d '{"name":"Ada"}'
curl -X POST http://localhost:3000/healthService/check \
  -H 'Content-Type: application/json' -d '{}'
curl http://localhost:3000/openapi.json
```

Each layer is available at `POST /<serviceName>/<layerName>`, using the key
provided to `createServer` as the service name. Send its input as JSON; a
successful response contains the JSON output, while an exposed error returns
`{ "error": ... }` with its HTTP status. Bun chooses the port using its normal defaults, including the `PORT`
environment variable. Call `server.stop()` to stop the server.

Layer inputs must use Valibot object schemas. Exposed layer outputs must also
use object schemas; wrap array, scalar, or nullable results in an object.

`GET /openapi.json` returns an OpenAPI 3.1 document generated from the layers'
Valibot input and output schemas. Transformations and custom validations that
cannot be represented in JSON Schema are omitted; for transformed outputs,
add a schema after the transformation to describe the resulting type.

### Topology

`GET /topology` describes the exposed services registered with `createServer`.
It returns an `exposedServices` object keyed by the names passed to `createServer`.
Each service lists utilities keyed by name with `input` and `output` schemas,
repositories and their callable method names, and layers keyed by name. Utility
and layer schemas are standalone JSON Schema documents (draft 2020-12).

Run `bun run exampleTopology.ts` from this directory to print a topology with
a service, layer, utility, and repository without starting an HTTP server.

Declare sidecars when constructing a service so they appear in the topology:

```ts
const greetService = createExposedService({
  utilities: { formatGreeting },
  repositories: { users: userRepository },
})(function ({ layer, result }) {
  return {
    greet: layer({ input: inputSchema, output: outputSchema })(async function ({
      name,
      utilities,
      repositories,
    }) {
      const user = await repositories.users.find(name);
      const [greeting] = await utilities.formatGreeting({ name: user.name });
      return result.ok({ greeting: greeting ?? "" });
    }),
  };
});
```

The endpoint reports declared service-level dependencies, not which layer calls
them. Dependencies accessed through imports or closures are not discoverable at
runtime and should be passed explicitly. Sidecar values and data are not exposed.
Schema conversion uses the same options and limitations as OpenAPI above.

Define a utility with `createUtility({ input: inputSchema, output: outputSchema })`
to validate its input and successful output and expose both schemas in topology.
The original `createUtility(inputSchema)` form remains supported; its output
schema is `null` in topology. For other functions without framework metadata,
both schema fields are `null`.

## CLI

`createCLI` builds a Commander program from exposed services. Call `parseAsync`
to run it:

```ts
const cli = createCLI({ greetService });
await cli.parseAsync(process.argv);
```

For example, `my-app greetService greet --name Ada` invokes the `greet` layer.
Input schemas must be objects. Field names become long options (camelCase becomes
kebab-case); strings and numbers are passed as text, booleans accept `--flag`,
`--flag true`, or `--flag false`, and objects, arrays, and other values use JSON.
The layer validates the resulting input, including required fields and defaults.
Results are printed as JSON; exposed errors go to stderr with a nonzero exit code.

`createServer` also provides a CLI factory with the same commands and options.
Pass the hosted server's base URL to send each invocation over HTTP:

```ts
const server = createServer({ greetService });
const cli = server.createServerCLI("https://api.example.com");
await cli.parseAsync(process.argv);
```

Each call to `createServerCLI` creates a fresh Commander program, which can be
configured independently. A base URL with a path is supported for servers
hosted behind a path prefix.

## MCP

`createMcp` exposes each service layer as a stateless Streamable HTTP MCP tool
named `<serviceName>.<layerName>`. Mount its Fetch handler at an MCP endpoint:

```ts
const mcp = createMcp("greeting-server", { greetService });
Bun.serve({
  idleTimeout: 120,
  routes: { "/mcp": mcp.fetch },
});
```

Tool inputs must be object schemas. Tool names must contain only letters,
digits, underscores, hyphens, and periods and be at most 128 characters;
ambiguous names are rejected. Input schemas are converted to JSON Schema, with
the same conversion limitations as the HTTP server. Layers validate and
transform the original input and their output. Successful results are JSON text;
exposed errors are MCP tool errors containing the status and error as JSON.
The required first argument sets the MCP server name.
