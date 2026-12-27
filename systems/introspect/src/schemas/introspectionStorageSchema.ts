import * as v from "valibot";

export type IntrospectionStorage = {
  put(key: string, value: string): Promise<void>;
};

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
