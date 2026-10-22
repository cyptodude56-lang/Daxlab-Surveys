import { Pool } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

// Neon's serverless driver over WebSockets: works on Vercel's Node runtime and
// supports real transactions (needed for the points ledger).
// DATABASE_URL is the POOLED connection string written by `neon deploy` into .env.local.

type DB = NeonDatabase<typeof schema>;
const globalForDb = globalThis as unknown as { db?: DB };

export function getDb(): DB {
  if (globalForDb.db) return globalForDb.db;
  const url = process.env.DATABASE_URL;
  if (!url) console.warn("DATABASE_URL is not set – run `neon deploy` to pull it into .env.local");
  // The pool connects lazily, so a missing URL only fails when a query actually runs.
  const db = drizzle({ client: new Pool({ connectionString: url ?? "postgresql://missing-database-url" }), schema });
  globalForDb.db = db; // one pool per server instance (also survives dev hot reloads)
  return db;
}

export { schema };
