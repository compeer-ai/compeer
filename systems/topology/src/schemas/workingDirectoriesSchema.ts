import * as v from "valibot";

export const workingDirectoriesSchema = v.pipe(
  v.array(
    v.pipe(
      v.string(),
      v.trim(),
      v.minLength(1),
      v.check(function (value) {
        const normalized = value.replace(/^\.\/+/, "").replace(/\/+$/, "");
        if (normalized === "" || normalized === ".") {
          return true;
        }
        if (
          normalized.startsWith("/") ||
          normalized.includes("\\") ||
          !/^[A-Za-z0-9._/-]+$/.test(normalized)
        ) {
          return false;
        }
        return normalized.split("/").every(function (segment) {
          return segment.length > 0 && segment !== "." && segment !== "..";
        });
      }, "Working directory must be a relative path without '..'"),
    ),
  ),
  v.minLength(1),
);
