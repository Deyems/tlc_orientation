import "server-only";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { libsql?: Client };

// DATABASE_URL is either a local file ("file:local.db") or a Turso URL ("libsql://…").
// Turso speaks HTTP, so there are no long-lived connections to manage on serverless.
const client =
  globalForDb.libsql ??
  createClient({
    url: process.env.DATABASE_URL ?? "file:local.db",
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });

if (!globalForDb.libsql) globalForDb.libsql = client;

export const db = drizzle(client, { schema });
export { schema };
