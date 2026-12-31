import type * as v from "valibot";

export function formatIssues(issues: readonly v.BaseIssue<unknown>[]): string {
  return issues
    .map(function (issue) {
      const path = issue.path
        ?.map(function (item) {
          return String(item.key);
        })
        .join(".");
      if (path) {
        return `${path}: ${issue.message}`;
      }
      return issue.message;
    })
    .join("; ");
}
