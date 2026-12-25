# @compeer-ai/introspect-system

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
