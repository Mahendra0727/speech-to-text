import "dotenv/config";
import pg from "pg";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing in environment variables");
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

export const connectDatabase = async () => {
  try {
    await pool.query("SELECT NOW()");
  } catch (error) {
    throw new Error("Unable to connect to the database");
  }
};
