import { createUtility } from "@compeer-ai/framework";
import * as v from "valibot";

const topologyCommentInputSchema = v.variant("status", [
  v.object({
    status: v.literal("missing"),
  }),
  v.object({
    status: v.literal("stale"),
  }),
  v.object({
    status: v.literal("matched"),
    owner: v.pipe(v.string(), v.minLength(1)),
    name: v.pipe(v.string(), v.minLength(1)),
    revision: v.pipe(v.string(), v.minLength(1)),
  }),
]);

export const topologyComment = createUtility(topologyCommentInputSchema)(
  function (input, { result }) {
    if (input.status === "missing") {
      return result.ok(
        "The `.compeer/topology.json` file does not exist in this change.",
      );
    }
    if (input.status === "stale") {
      return result.ok(
        "The topology in this change may not match the latest revision.",
      );
    }
    return result.ok(
      `The topology of this change can be viewed at https://cloud.compeer.dev/github/${input.owner}/${input.name}/${input.revision}.`,
    );
  },
);
