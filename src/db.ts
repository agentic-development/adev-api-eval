import pg from "pg";

const { Pool } = pg;

const DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgresql://postgres:postgres@localhost:5432/bookstore";

export const pool = new Pool({ connectionString: DATABASE_URL });

export const db = {
  async query(text: string, params?: unknown[]) {
    return pool.query(text, params);
  },
};
