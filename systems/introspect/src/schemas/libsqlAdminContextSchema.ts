import * as v from "valibot";

export const libsqlAdminContextSchema = v.object({
  libsqlAdminUrl: v.pipe(v.string(), v.url()),
});
