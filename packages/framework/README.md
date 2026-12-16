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

Run the standalone server example with `bun run server.example.ts`. It stays
running until stopped (Ctrl+C). In another terminal, try:

```bash
curl -X POST http://localhost:3000/greetService/greet \
  -H 'Content-Type: application/json' -d '{"name":"Ada"}'
curl -X POST http://localhost:3000/healthService/check \
  -H 'Content-Type: application/json' -d '{}'
curl http://localhost:3000/openapi.json
```

Pass exposed services to `createServer` to start a Bun HTTP server:

```ts
const server = createServer({ greetService, anotherService });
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
