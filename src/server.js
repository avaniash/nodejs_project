import "dotenv/config";
import { loadEnv } from "./config/env.js";
import { pool } from "./config/db.js";
import app from "./app.js";

const env = loadEnv();

const server = app.listen(env.PORT, () => {
  console.log(
    `${env.APP_NAME} Express server listening on http://localhost:${env.PORT} (${env.NODE_ENV})`
  );
});

let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\nReceived ${signal}. Closing HTTP server and PostgreSQL pool...`);

  server.close(async () => {
    try {
      await pool.end();
      console.log("Shutdown complete.");
      process.exit(0);
    } catch (err) {
      console.error("Error during pool shutdown:", err.message);
      process.exit(1);
    }
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
