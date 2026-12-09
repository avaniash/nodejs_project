import fs from "node:fs/promises";
import path from "node:path";

// Build an absolute path relative to this file so it works from any folder.
const LOG_DIR = path.join(import.meta.dirname, "../../logs");
const LOG_FILE = path.join(LOG_DIR, "requests.log");

/**
 * Append one request log line asynchronously without blocking other requests.
 */
export async function logRequest(method, url) {
  const line = `[${new Date().toISOString()}] ${method} ${url}\n`;
  console.log(line.trim());

  try {
    await fs.mkdir(LOG_DIR, { recursive: true });
    await fs.appendFile(LOG_FILE, line, "utf8");
  } catch (err) {
    // Logging failure shouldn't crash the whole server.
    console.error("Failed to write request log:", err.message);
  }
}
