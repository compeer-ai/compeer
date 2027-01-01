import { createUtility } from "@compeer-ai/core/utility";
import * as v from "valibot";
import { githubOidcAudience } from "@/constants";
import { workingDirectoriesSchema } from "@/schemas/workingDirectoriesSchema";

export const onboardingWorkflow = createUtility(
  v.object({
    workingDirectories: workingDirectoriesSchema,
    publicUrl: v.pipe(v.string(), v.minLength(1)),
  }),
)(function ({ workingDirectories, publicUrl }, { result }) {
  const topologyUrl = `${publicUrl.replace(/\/+$/, "")}/githubWebhookExposedService/handleDeploymentStatus`;
  const directoryArguments = workingDirectories
    .map(function (directory, index) {
      const continuation = index < workingDirectories.length - 1 ? " \\" : "";
      return `            --working-directory "${directory}"${continuation}`;
    })
    .join("\n");
  const workflow = `name: Compeer Topology

on:
  pull_request:
    types: [opened, synchronize, reopened]

permissions:
  contents: write
  id-token: write

concurrency:
  group: compeer-topology-\${{ github.event.pull_request.number }}
  cancel-in-progress: true

jobs:
  topology:
    if: github.actor != 'github-actions[bot]' && github.event.pull_request.head.repo.full_name == github.repository
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
        with:
          ref: \${{ github.event.pull_request.head.ref }}
          fetch-depth: 0

      - name: Setup Bun
        uses: oven-sh/setup-bun@v2

      - name: Install dependencies
        run: bun install

      - name: Generate topology
        run: |
          mkdir -p .compeer
          bunx @compeer-ai/topology-cli \\
            --revision "\${{ github.event.pull_request.head.sha }}" \\
            --output .compeer/topology.json \\
${directoryArguments}

      - name: Commit topology
        run: |
          if git diff --quiet -- .compeer/topology.json && git ls-files --error-unmatch .compeer/topology.json >/dev/null 2>&1; then
            echo "Topology unchanged"
            exit 0
          fi
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add .compeer/topology.json
          git commit -m "chore: update topology [skip ci]"
          git push

      - name: Send topology
        env:
          TOPOLOGY_URL: "${topologyUrl}"
          TOPOLOGY_OIDC_AUDIENCE: "${githubOidcAudience}"
        run: |
          OIDC_TOKEN=$(curl -sS -H "Authorization: bearer $ACTIONS_ID_TOKEN_REQUEST_TOKEN" "$ACTIONS_ID_TOKEN_REQUEST_URL&audience=\${TOPOLOGY_OIDC_AUDIENCE}" | jq -r '.value')
          jq -n \
            --arg owner "\${{ github.repository_owner }}" \
            --arg name "\${{ github.event.pull_request.head.repo.name }}" \
            --argjson pullRequestNumber "\${{ github.event.pull_request.number }}" \
            --arg headSha "\${{ github.event.pull_request.head.sha }}" \
            --slurpfile topology .compeer/topology.json \
            '{repository: {owner: $owner, name: $name}, pullRequestNumber: $pullRequestNumber, headSha: $headSha, topology: $topology[0]}' > /tmp/topology-payload.json
          curl -fsS -X POST "$TOPOLOGY_URL" \
            -H "Authorization: Bearer $OIDC_TOKEN" \
            -H "Content-Type: application/json" \
            --data @/tmp/topology-payload.json
`;
  return result.ok(workflow);
});
