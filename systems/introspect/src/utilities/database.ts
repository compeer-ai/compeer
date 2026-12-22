import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./tables";

export function createDatabase(url: string, authToken?: string) {
  const client = createClient({ url, authToken });
  return drizzle({ client, schema });
}
