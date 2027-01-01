# @compeer-ai/topology-system

Run the server locally with `bun run dev`, or deploy the Cloudflare Worker with
`bun run deploy` after authenticating with Wrangler. The server exposes the
framework's `/_alive`, `/topology`, and `/openapi.json` endpoints.

## GitHub integration

Create the D1 database with
`bunx wrangler d1 create compeer-topology`, replace
`REPLACE_WITH_D1_DATABASE_ID` in `wrangler.jsonc`, and apply the migrations with
`bunx wrangler d1 migrations apply TOPOLOGY_DB --local` or `--remote`. Generate
new migrations with `bunx drizzle-kit generate`.

Configure these environment variables on the Worker:

- `GITHUB_APP_ID`
- `GITHUB_APP_PRIVATE_KEY`
- `GITHUB_APP_SLUG`
- `TOPOLOGY_PUBLIC_URL`

### Onboarding

- `POST /githubOnboardingExposedService/readInstallUrl` returns the GitHub App
  installation URL.
- `POST /githubOnboardingExposedService/onboard` accepts:

```json
{
  "installationId": "123",
  "repositories": [{ "owner": "acme", "name": "app" }],
  "workingDirectories": ["apps/api", "packages/core"]
}
```

`repositories` is optional; when omitted, all repositories accessible to the
installation are onboarded. The service stores the installation and
repositories in D1 and registers a GitHub repository webhook on each repository
for `deployment_status` events, pointing at
`POST /githubWebhookExposedService/handleDeploymentStatus`.

### Webhook

`POST /githubWebhookExposedService/handleDeploymentStatus` listens for GitHub deployment
environment updates. When a deployment succeeds, it requests `/_topology` from
the deployment URL. If the response is `200` and contains a valid topology, it
adds a deployment status with `log_url` set to
`https://cloud.compeer.dev/topology/{owner}/{repo}/{environment}`.

To run the server in Docker from the repository root:

```sh
docker compose -f systems/topology/compose.yaml up --build
```
