import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@shared/schema";

// Self-hosted Postgres on ht-prod-1 (Coolify resource "jealousfork-postgres").
// The old Render/Neon database was shut down; it made orders memory-only and broke the contact form (2027-01-01).
if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
});
pool.on("error", (err) => console.error("Postgres pool error:", err.message));

export const db = drizzle(pool, { schema });
