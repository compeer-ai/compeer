import { createUtility } from "@compeer-ai/framework";
import * as v from "valibot";
import { workingDirectoriesSchema } from "@/schemas/workingDirectoriesSchema";

export const onboardingWorkflow = createUtility(
  v.object({
    workingDirectories: workingDirectoriesSchema,
  }),
)(function ({ workingDirectories }, { result }) {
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
`;
  return result.ok(workflow);
});
