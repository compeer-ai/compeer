import { createExposedService } from "@compeer-ai/core/exposed-service";
import * as v from "valibot";
import { topologyRepository } from "@/repositories/topologyRepository";
import { storedTopologySchema } from "@/schemas/storedTopologySchema";
import { workerCacheService } from "@/services/workerCacheService";

export const topologyExposedService = createExposedService({
  cache: workerCacheService,
  repositories: { topologyRepository },
})(function ({ layer, result }) {
  return {
    githubPullRequestTopology: layer({
      input: v.object({
        owner: v.pipe(v.string(), v.minLength(1)),
        name: v.pipe(v.string(), v.minLength(1)),
        revision: v.pipe(v.string(), v.minLength(1)),
      }),
      output: storedTopologySchema,
    })(async function ({ owner, name, revision }, { repositories }) {
      const [topology, topologyError] =
        await repositories.topologyRepository.findByOwnerNameRevision({
          owner,
          name,
          revision,
        });
      if (topologyError !== null) {
        return result.internalServerError(topologyError);
      }
      if (!topology) {
        return result.notFound(
          `Topology was not found for "${owner}/${name}" at revision "${revision}"`,
        );
      }
      const parsed = v.safeParse(storedTopologySchema, topology.topology);
      if (!parsed.success) {
        return result.internalServerError(parsed.issues);
      }
      return result.ok(parsed.output);
    }),
  };
});
