import type * as v from "valibot";

export type ObjectSchema = v.BaseSchema<
  unknown,
  unknown,
  v.BaseIssue<unknown>
> & {
  readonly type:
    "object" | "loose_object" | "strict_object" | "object_with_rest";
};
