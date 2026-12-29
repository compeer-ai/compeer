import * as v from "valibot";

const schemaTopology = v.object({
  input: v.unknown(),
  output: v.unknown(),
  documentation: v.optional(v.string()),
});

export const topologySchema = v.object({
  exposedServices: v.record(
    v.string(),
    v.object({
      documentation: v.optional(v.string()),
      utilities: v.record(v.string(), schemaTopology),
      repositories: v.record(
        v.string(),
        v.object({
          methods: v.array(v.string()),
          documentation: v.optional(v.string()),
        }),
      ),
      layers: v.record(v.string(), schemaTopology),
    }),
  ),
});
