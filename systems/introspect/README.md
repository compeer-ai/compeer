# @compeer-ai/introspect-system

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
curl http://localhost:3000/topology
```

Pass `X-Tenant-Id: local` to service endpoints. Data persists in the
`libsql-data` Docker volume. The sidecar is unauthenticated and intended for
local development only. Keep the trailing slash in path-based database URLs so
the libSQL client retains the tenant namespace when constructing requests.

## Cloudflare Workers deployment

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

The exposed `multitenancyService` provides two provisioning endpoints. Set
`TURSO_ORG_NAME` and `TURSO_API_TOKEN` for `POST /multitenancyService/createTursoDatabase`,
which accepts `{"name":"tenant-123","group":"default"}`; `group` is optional
and defaults to `default`, which must already exist. For self-hosted sqld, set
`LIBSQL_ADMIN_URL` to its admin endpoint (for example `http://db:9090`) and use
`POST /multitenancyService/createSelfHostedDatabase` with
`{"name":"tenant-123"}` and an optional `dumpUrl` field. Names use the tenant
ID rules above. Provisioning does not run database migrations.
