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

## Utility dependencies

Pass `utilities`, `repositories`, and `services` in the second argument to
`createUtility`, alongside any `loggers`. The handler receives the resolved,
typed dependencies in its helpers argument:

```ts
const lookup = createUtility(v.object({ id: v.string() }), {
  utilities: { normalize },
  repositories: { records },
  services: { audit },
})(async function ({ id }, { utilities, repositories, services, result }) {
  const [normalized, error] = await utilities.normalize(id);
  if (error !== null) {
    return result.error(error);
  }
  const record = await repositories.records.find(normalized);
  await services.audit.record({ id: normalized });
  return result.ok(record);
});
```

This also works with the `{ input, output }` schema form. Dependencies are
resolved after input validation, and injected dependencies receive the current
invocation context, including through nested utilities. Utilities called as
service dependencies receive it automatically; direct calls may provide it as
an optional second argument, `lookup(input, context)`.

## Interfaces

Define a service contract with `createInterface`. Interface layers declare an
input schema and an optional output schema, but no handler. Implement the
interface with `createService({ implements: interface })` or
`createExposedService({ implements: interface })`; the callback receives an
`implement` helper keyed by layer name that reuses the interface schemas and
returns a normal layer function.

```ts
const greeterInterface = createInterface()(function ({ layer }) {
  return {
    greet: layer({
      input: v.object({ name: v.string() }),
      output: v.string(),
    }),
  };
});

const greeter = createService({ implements: greeterInterface })(function ({
  implement,
  result,
}) {
  return {
    greet: implement.greet(function ({ name }) {
      return result.ok(`Hello ${name}`);
    }),
  };
});
```

Successful outputs are validated against an interface layer's output schema.
`createExposedService` requires an object output schema for every implemented
layer.

## Caching

The framework exports `cacheInterface`, a service interface with `get`, `add`,
and `invalidateByKey` layers. Implement it with `createService` and pass the
implementation as `cache` to `createService` or `createExposedService`:

```ts
const cache = createService({ implements: cacheInterface })(function ({
  implement,
  result,
}) {
  const values = new Map<string, unknown>();
  return {
    get: implement.get(function ({ key }) {
      if (!values.has(key)) {
        return result.ok({ hit: false });
      }
      return result.ok({ hit: true, value: values.get(key) });
    }),
    add: implement.add(function ({ key, value }) {
      values.set(key, value);
      return result.ok(undefined);
    }),
    invalidateByKey: implement.invalidateByKey(function ({ key }) {
      values.delete(key);
      return result.ok(undefined);
    }),
  };
});
```

`get` returns `{ hit: true, value }` on a cache hit or `{ hit: false }` on a
miss. The framework derives a deterministic key from the validated layer input.
Every layer is cached by default; pass `cache: false` to a layer to opt out.
When a cache is wired, each cached layer has an `invalidate(input, context?)`
method that validates the input and removes its cache entry:

```ts
const service = createService({ cache })(function ({ layer, result }) {
  return {
    find: layer({
      input: v.object({ id: v.string() }),
    })(function ({ id }) {
      return result.ok(id);
    }),
  };
});

await service.find({ id: "one" });
await service.find.invalidate({ id: "one" });
```

Middleware and input validation run before cache lookup. Errors and thrown
exceptions are never cached, and cache read/write failures fail open so the
layer still runs. Exposed services validate cached output before returning it.
A cache implementation can also be wrapped with `inject` to resolve it from the
invocation context.

## Middleware and context

Create a context from a Valibot object schema. `set` validates and transforms
each value using its field schema; invalid values throw a Valibot error. `get`
returns the transformed value or `undefined` if it has not been set; `require`
returns a non-null value or throws if it is missing or null. Each
context instance holds its own values; create one per request when isolation is
needed.

```ts
const context = createContext(
  v.object({
    userRole: v.string(),
    userId: v.string(),
  }),
);

context.set("userRole", "admin");
const authorize = createMiddleware({ context })(function ({
  context,
  error,
  next,
}) {
  if (context.get("userRole") !== "admin") {
    return error("Invalid role");
  }
  next();
});

const [_, failure] = await authorize();
if (failure !== null) {
  console.error(failure);
}
```

Middleware handlers receive the typed context and may be synchronous or asynchronous. Calling `next()` marks
the invocation successful (`[undefined, null]`); returning `error(value)`
produces `[null, value]`. If neither happens, the invocation rejects. A returned
error takes precedence even if `next()` was called earlier.

Handlers also receive `middlewareResult`, which is exported from the package
and provides `error`, `errorWithStatus`, and the status helpers from
`exposedResult`. For example, `middlewareResult.forbidden("Invalid role")`
returns a status-bearing error suitable for an exposed service. The `error`
and `errorWithStatus` helpers remain available directly on the handler argument.

To include an HTTP status in a middleware error, use the `errorWithStatus`
helper, which has the same curried API and error shape as
`exposedResult.errorWithStatus`:

```ts
const authorizeWithStatus = createMiddleware({ context })(function ({
  context,
  errorWithStatus,
  next,
}) {
  if (context.get("userRole") !== "admin") {
    return errorWithStatus(403)("Invalid role");
  }
  next();
});
```

The error result is `[null, { status: 403, error: "Invalid role" }]`.

Pass middleware factories to `createService` or `createExposedService` to run
them for every layer. A factory receives the invocation's context and creates
the middleware with `createMiddleware`. Middleware runs in array order before
layer input validation; the first error prevents later middleware, validation,
and the layer handler from running. Layer handlers receive the same context in
their dependencies. Entrypoints may still parse transport input first (for
example, the server rejects malformed JSON before invoking a layer).
Exposed services require status-bearing middleware errors; regular services
may also use `error` for errors without a status.

For a middleware-protected service, `createServer` and `createMcp` require a
`context` factory in their options. It receives the incoming `Request` and is
called separately for each layer or tool invocation. `createCLI` also accepts a
context factory, called without arguments for each command. Direct layer calls
must pass their context as the second argument. Factories may be asynchronous.
Services without middleware continue to work without a context factory.
The server parses layer input from a clone when a context factory is present,
so the factory can also read the original request body.

Middleware can register cleanup with `defer(function () { ... })`. Cleanups run
in reverse order after the layer completes, including on validation errors,
middleware errors, and thrown exceptions. This makes middleware suitable for
request-scoped resources such as database connections.

Use `inject` for a repository, utility, or nested service that needs a typed
request context at construction time. A context schema or factory provides the
type; the entrypoint supplies the actual context. The callback runs after middleware,
once for each layer invocation that resolves the dependency:

```ts
const repository = inject({ context: contextSchema })(function ({ context }) {
  const db = context.require("db");
  return createRepository({ table, db })(function ({ query, result }) {
    return {};
  });
});
```

Register the injected value in a service's `repositories`, `utilities`, or
`services` dependencies. The layer receives the resolved value. To use an
injected value directly, call it with a context first: `repository(context)`.
The `db` argument to `createRepository` is inferred from the context value.
Nested services also receive the invocation context when called as dependencies.
Use a fresh context for every concurrent request.

Run `bun run exampleMiddlewareServer.ts` from this directory for a complete
server example. It configures middleware on the service and creates a fresh
context for each request. The example headers are illustrative and are not
authentication.

## Matcher

`createMatcher` defines a matcher that accepts any input and returns a result.
Each `match` case pairs an object schema with a handler. Schemas only check the
input; the first matching handler runs and its result is returned. All schemas
passed to `match` must be object schemas with the same type and shape, and all
handlers must return the same `result.ok` type. Cases are evaluated in parallel
with `Promise.all`.

```ts
const matcher = createMatcher()(function ({ match, result }) {
  return {
    text: match(textSchema, function ({ value }) {
      return result.ok(value.trim());
    }),
    count: match(countSchema, async function ({ value }) {
      return result.ok(String(value));
    }),
  };
});

const [value, error] = await matcher(input);
```

If no schema matches, the matcher returns the validation issues from the
cases as its error.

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

## Client

`createClient` defines typed HTTP requests using `request.get`, `request.head`,
`request.post`, `request.put`, `request.patch`, `request.delete`, and
`request.options`. Each takes a path and expected response format
(`application/json` or `text/plain`). Inputs and JSON outputs are validated and
transformed with Valibot schemas.

```ts
import { createClient, RequestMimeType } from "@compeer-ai/framework";
import * as v from "valibot";

const controller = new AbortController();
const client = createClient({
  baseUrl: new URL("https://api.example.com/v1/"),
})(function ({ request }) {
  return {
    greet: request.post(
      "/greetService/greet",
      RequestMimeType.JSON,
    )({
      input: v.object({ name: v.string() }),
      output: v.object({ greeting: v.string() }),
    }),
    search: request.get(
      "/search",
      RequestMimeType.TEXT,
    )({
      input: v.object({ query: v.string() }),
    }),
  };
});

const [value, error] = await client.greet(
  { name: "Ada" },
  { headers: { Authorization: "Bearer token" }, abortController: controller },
);
if (error !== null) {
  console.error(error.status, error.error);
} else {
  console.log(value.greeting);
}
const [text] = await client.search({ query: "Ada" });
// Call controller.abort() to cancel the request using that controller.
```

GET requests require an input schema whose parsed output is an object. Its
string, number, and boolean properties become URL search parameters; arrays
produce repeated parameters, and null or undefined values are omitted. HEAD
has no input schema. Other methods send validated input as JSON. Text responses
return a string without an output schema. For HEAD and 204/205 responses,
JSON validates `undefined` (use `v.undefined()`), and text returns `""`.

Paths are resolved relative to the base URL, including its path prefix. Each
call can supply `headers` (a `HeadersInit`) and an `abortController`. The
client sets `Accept` from the selected response format and `Content-Type` to
`application/json` for JSON request bodies, unless supplied in headers.

Client calls return `ExternalResult`: HTTP errors preserve the response status
and the server's `error` value (or the whole JSON or text body). Responses,
including errors, are decoded using the selected format. Validation, network, serialization, cancellation, and successful
response JSON parsing failures have a `null` status. If an HTTP error response
cannot be parsed as JSON, its status is preserved with the parsing error.
`externalResult` also exports status helpers like `exposedResult`.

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
