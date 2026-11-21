import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";

const connectionString = process.env.DATABASE_URL?.trim();

if (!connectionString) {
  throw new Error("DATABASE_URL is not set.");
}

try {
  const url = new URL(connectionString);
  if (url.protocol !== "postgresql:" && url.protocol !== "postgres:") {
    throw new Error("bad protocol");
  }
} catch {
  throw new Error(
    "DATABASE_URL is not a valid Postgres URL. It must look like postgresql://user:password@host/db?sslmode=require (no 'psql' prefix, special characters in the password percent-encoded).",
  );
}

neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString });
export const db = drizzle({ client: pool });
