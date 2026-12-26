import pg from "pg";
export function createPool() {
  if (!process.env.DATABASE_URL)
    throw new Error("DATABASE_URL is required. Copy .env.example to .env.");
  return new pg.Pool({ connectionString: process.env.DATABASE_URL });
}
