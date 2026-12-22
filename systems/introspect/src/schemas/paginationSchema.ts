import * as v from "valibot";

export const paginationNumber = v.pipe(
  v.string(),
  v.transform(Number),
  v.number(),
  v.safeInteger(),
);

export const paginationSchema = v.object({
  limit: v.pipe(paginationNumber, v.minValue(1)),
  offset: paginationNumber,
});
