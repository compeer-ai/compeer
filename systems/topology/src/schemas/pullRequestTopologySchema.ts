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

export const storedTopologySchema = v.pipe(
  v.looseObject({
    revision: v.optional(v.string()),
    workingDirectories: v.optional(v.array(v.unknown())),
    exposedServices: v.optional(v.record(v.string(), v.unknown())),
  }),
  v.check(function (value) {
    return (
      v.is(pullRequestTopologySchema, value) || v.is(topologySchema, value)
    );
  }, "Invalid topology"),
);
