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

`GET /openapi.json` returns an OpenAPI 3.1 document generated from the layers'
Valibot input and output schemas. Transformations and custom validations that
cannot be represented in JSON Schema are omitted; for transformed outputs,
add a schema after the transformation to describe the resulting type.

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
