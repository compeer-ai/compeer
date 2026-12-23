# Introspect topology

Use this composite action after checking out the repository and installing the
server's dependencies. The server module must export the result of
`createServer`; importing it should not start a listener. The action serves
that handler on an automatically assigned local port and fetches `/topology`.

```yaml
steps:
  - uses: actions/checkout@v4
  - uses: oven-sh/setup-bun@v2
  - run: bun install --frozen-lockfile
  - uses: ./.github/workflows/introspect
    with:
      server-module: systems/introspect/src/server.ts
      server-export: server
```

For another repository, reference this action by its repository and a pinned
revision. The module path is relative to the checked-out repository. Set
`server-export: default` for a default export. Configure any
environment variables the server needs on the action step. The action stops its
listener after printing the JSON topology, and fails if the import or endpoint
fails.
