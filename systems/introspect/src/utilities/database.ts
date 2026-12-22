import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "@/utilities/tables";

export function createDatabase(url: string, authToken?: string) {
  const client = createClient({ url, authToken });
  return drizzle({ client, schema });
}

export const db = createDatabase(
  process.env.TURSO_DATABASE_URL ?? "file:local.db",
  process.env.TURSO_AUTH_TOKEN,
);
