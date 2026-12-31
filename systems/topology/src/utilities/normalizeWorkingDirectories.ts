import { createUtility } from "@compeer-ai/core/utility";
import * as v from "valibot";
import { leadingDotSlashPattern, trailingSlashPattern } from "@/constants";
import { workingDirectoriesSchema } from "@/schemas/workingDirectoriesSchema";

export const normalizeWorkingDirectories = createUtility(
  v.object({
    workingDirectories: workingDirectoriesSchema,
  }),
)(function ({ workingDirectories }, { result }) {
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const directory of workingDirectories) {
    const value = directory
      .trim()
      .replace(leadingDotSlashPattern, "")
      .replace(trailingSlashPattern, "");
    let finalValue = value;
    if (finalValue === "") {
      finalValue = ".";
    }
    if (!seen.has(finalValue)) {
      seen.add(finalValue);
      normalized.push(finalValue);
    }
  }
  return result.ok(normalized);
});
