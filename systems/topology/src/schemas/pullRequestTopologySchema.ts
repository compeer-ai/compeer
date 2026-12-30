import * as v from "valibot";
import { topologySchema } from "@/schemas/topologySchema";

export const pullRequestTopologySchema = v.object({
  revision: v.pipe(v.string(), v.minLength(1)),
  workingDirectories: v.array(
    v.object({
      workingDirectory: v.pipe(v.string(), v.minLength(1)),
      topology: topologySchema,
    }),
  ),
});
