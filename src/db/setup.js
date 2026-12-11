import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import pg from "pg";
import { normalizeConnectionString } from "../config/db.js";

const { Client } = pg;

// Use direct (unpooled) URL for schema migrations per Neon best practices.
const rawUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

if (!rawUrl) {
  console.error("Missing DATABASE_URL_UNPOOLED / DATABASE_URL in .env");
  process.exit(1);
}

const sqlDir = path.join(import.meta.dirname, "../../sql");

async function runSqlFile(client, filename) {
  const filePath = path.join(sqlDir, filename);
  const sql = await fs.readFile(filePath, "utf8");
  await client.query(sql);
  console.log(`Applied ${filename}`);
}

const client = new Client({
  connectionString: normalizeConnectionString(rawUrl),
});

try {
  await client.connect();
  await runSqlFile(client, "001_schema.sql");
  await runSqlFile(client, "002_seed.sql");
  await runSqlFile(client, "003_indexes.sql");
  await runSqlFile(client, "004_refresh_tokens.sql");
  console.log("Database setup complete.");
} finally {
  await client.end();
}
