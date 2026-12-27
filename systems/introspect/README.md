# @compeer-ai/introspect-system

Run the server locally with `bun run dev`, or deploy the Cloudflare Worker with
`bun run deploy` after authenticating with Wrangler. The server exposes the
framework's `/_alive`, `/topology`, and `/openapi.json` endpoints.

To run the server in Docker from the repository root:

```sh
docker compose -f systems/introspect/compose.yaml up --build
```
