# @compeer-ai/introspect-system

Run the server locally with `bun run dev`, or deploy the Cloudflare Worker with
`bun run deploy` after authenticating with Wrangler. The server exposes the
framework's `/_alive`, `/topology`, and `/openapi.json` endpoints. Submit a
topology to `POST /introspectionExposedService/create` to store it in Workers KV
and receive its UUID as `{"id":"..."}`.

Before deploying, create the KV namespace with
`bunx wrangler kv namespace create INTROSPECTIONS` and replace
`REPLACE_WITH_KV_NAMESPACE_ID` in `wrangler.jsonc` with the returned ID. The
standalone Bun server has no KV binding and cannot store introspections.

To run the server in Docker from the repository root:

```sh
docker compose -f systems/introspect/compose.yaml up --build
```
