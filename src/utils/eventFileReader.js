import fs from "node:fs/promises";
import path from "node:path";

const EVENTS_FILE = path.join(import.meta.dirname, "../../data/sample-events.json");

/**
 * Read and parse sample events from disk asynchronously.
 */
export async function readSampleEvents() {
  const rawJson = await fs.readFile(EVENTS_FILE, "utf8");
  return JSON.parse(rawJson);
}