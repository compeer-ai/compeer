# @compeer-ai/introspect-system

## Tenant onboarding

Provision and migrate an internal database at the URL obtained by replacing
`{tenantId}` with `internal` in `TURSO_DATABASE_URL`. It stores tenant
configuration in its `tenant` table. Create a tenant by sending JSON
`{"name":"Example"}` to `POST /multitenancyExposedService/onboardCloud` for
Turso or `POST /multitenancyExposedService/onboardSelfHosted` for libSQL. The
response contains its UUID and name. Remove the tenant and its database with
`POST /multitenancyExposedService/offboardCloud` or
`POST /multitenancyExposedService/offboardSelfHosted`, respectively, using
JSON `{"id":"<uuid>"}`.

Set `TURSO_ORG_NAME` and `TURSO_API_TOKEN` for the cloud layers (which use an
existing `default` group), or `LIBSQL_ADMIN_URL` for the self-hosted layers.
Run the tenant migrations separately before using the tenant's other services.

## Local Docker deployment

From the repository root, start the server and a persistent libSQL sidecar:

```sh
docker compose -f systems/introspect/compose.yaml up --build -d
```

Create and migrate a database for each tenant before sending requests. For
example, to provision the `local` tenant:

```sh
curl -X POST http://localhost:9090/v1/namespaces/local/create
docker compose -f systems/introspect/compose.yaml exec -e TURSO_DATABASE_URL=http://db:8080/dev/local/ server bun run db:migrate
curl -X POST http://localhost:9090/v1/namespaces/internal/create
docker compose -f systems/introspect/compose.yaml exec -e TURSO_DATABASE_URL=http://db:8080/dev/internal/ server bun run db:migrate
curl http://localhost:3000/topology
```

Pass `X-Tenant-Id: local` to service endpoints. Data persists in the
`libsql-data` Docker volume. The sidecar is unauthenticated and intended for
local development only. Keep the trailing slash in path-based database URLs so
the libSQL client retains the tenant namespace when constructing requests.

## Cloudflare Workers deployment

Create a Workers KV namespace with `bunx wrangler kv namespace create INTROSPECTIONS`
and replace `REPLACE_WITH_KV_NAMESPACE_ID` in `wrangler.jsonc` with its ID.
The `INTROSPECTIONS` binding stores the JSON topology submitted to
`POST /introspectionExposedService/create`, keyed by the UUID returned as
`{"id":"..."}`. The endpoint does not require a tenant header. The standalone
Bun server has no KV binding and returns an error for this endpoint.

Authenticate with Wrangler and configure the database URL template and token as
Worker secrets, then deploy from this directory:

```sh
bunx wrangler login
bunx wrangler secret put TURSO_DATABASE_URL
bunx wrangler secret put TURSO_AUTH_TOKEN
bun run deploy
```

The Worker uses the libSQL HTTP client and Node.js compatibility for existing
dependencies and environment variable access. Provision and migrate each
tenant database separately before using it.

## Tenant database connections

Set `TURSO_DATABASE_URL` to a libSQL connection URL template containing
`{tenantId}`, for example `libsql://{tenantId}.example.com`. Set
`TURSO_AUTH_TOKEN` as well; it may be empty when authentication is not required.
The same template
mechanism works with self-hosted sqld and hosted Turso; the host must route each
resulting URL to the corresponding existing tenant database.

Each service request must include an `X-Tenant-Id` header. Tenant IDs are
lowercase DNS labels of up to 63 characters, containing letters, digits, and
interior hyphens. The server creates a fresh context for each request and closes
the tenant connection after the operation. The header identifies a tenant but does
not authenticate or authorize the caller; deployments must verify tenant access
at a trusted boundary before accepting requests.

Provisioning and migrating tenant databases are separate operations. For
`db:migrate`, set `TURSO_DATABASE_URL` to the actual URL of the tenant database
being migrated rather than the server's URL template.
