# @compeer-ai/topology-system

Run the server locally with `bun run dev`, or deploy the Cloudflare Worker with
`bun run deploy` after authenticating with Wrangler. The server exposes the
framework's `/_alive`, `/topology`, and `/openapi.json` endpoints. Submit a
topology to `POST /introspectionExposedService/create` to store it in Workers KV
and receive its UUID as `{"id":"..."}`.

Before deploying, create the KV namespace with
`bunx wrangler kv namespace create INTROSPECTIONS` and replace
`REPLACE_WITH_KV_NAMESPACE_ID` in `wrangler.jsonc` with the returned ID. The
standalone Bun server has no KV binding and cannot store introspections.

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
- `GITHUB_WEBHOOK_SECRET`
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
installation are onboarded. The service stores the installation, repositories,
and working directories in D1, creates a `push` webhook on each repository, and
opens a PR adding `.compeer/.gitkeep` and
`.github/workflows/compeer-topology.yml`.

### Generated GitHub Action

The generated workflow runs on pull requests. It uses
`bunx @compeer-ai/topology-cli` for each configured working directory, writes
`.compeer/topology.json` with the source revision, and commits the file back to
the PR branch with `[skip ci]`. That push triggers the repository webhook.

### Webhook

`POST /githubWebhookExposedService/handle` verifies the
`X-Hub-Signature-256` signature, finds the PR associated with the pushed commit,
and reads `.compeer/topology.json`. It comments on the PR when the file is
missing, when the topology revision matches the latest source revision (with a
link to `https://cloud.compeer.dev/github/{owner}/{repo}/{revision}`), or when
it may not match the latest revision.

To run the server in Docker from the repository root:

```sh
docker compose -f systems/topology/compose.yaml up --build
```
