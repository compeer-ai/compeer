import * as v from "valibot";

export const instanceInsertSchema = v.object({
  name: v.pipe(v.string(), v.minLength(1)),
});

export const instanceSelectSchema = v.object({
  id: v.pipe(v.string(), v.uuid()),
  name: v.string(),
});
