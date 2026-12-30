import * as v from "valibot";
import type { Database } from "@/database";

export const databaseContextSchema = v.object({
  db: v.custom<Database>(function (value) {
    return value !== null && typeof value === "object";
  }),
});
