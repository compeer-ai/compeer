import * as v from "valibot";

export const timestampSchema = v.union([
  v.date(),
  v.pipe(
    v.string(),
    v.isoTimestamp(),
    v.transform(function (value) {
      return new Date(value);
    }),
    v.date(),
  ),
]);
