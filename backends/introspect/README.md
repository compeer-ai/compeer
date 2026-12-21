# Introspect backend

The Introspect backend is a Bun workspace using `@compeer-ai/framework`.
It starts with no exposed services; services can be registered in `src/index.ts`.

From the repository root, install dependencies with `bun install`, then run:

```sh
bun run --filter @compeer-ai/introspect-backend dev
```

The server uses Bun's default port (3000), configurable with `PORT`. Its
OpenAPI document is available at `/openapi.json`. Use `start` instead of `dev`
to run without watching for changes, or `typecheck` to check the TypeScript.
