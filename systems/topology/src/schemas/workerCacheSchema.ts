import * as v from "valibot";
import type { WorkerCache } from "@/models/workerCache";

export const workerCacheSchema = v.object({
  workerCache: v.custom<WorkerCache>(function (value) {
    if (value === null || typeof value !== "object") {
      return false;
    }
    return (
      "match" in value &&
      typeof value.match === "function" &&
      "put" in value &&
      typeof value.put === "function" &&
      "delete" in value &&
      typeof value.delete === "function"
    );
  }),
});
