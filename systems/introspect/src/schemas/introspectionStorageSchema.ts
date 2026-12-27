import * as v from "valibot";
import type { IntrospectionStorage } from "@/models/introspectionStorage";

export const introspectionStorageSchema = v.object({
  introspectionStorage: v.custom<IntrospectionStorage>(function (value) {
    return (
      value !== null &&
      typeof value === "object" &&
      "put" in value &&
      typeof value.put === "function"
    );
  }),
});
