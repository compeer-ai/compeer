import { drizzle } from "drizzle-orm/d1";
import * as schema from "@/tables";

export function createDatabase(binding: unknown) {
  return drizzle(binding as never, { schema });
}

export type Database = ReturnType<typeof createDatabase>;
