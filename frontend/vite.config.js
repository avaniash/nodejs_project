import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:3000",
      "/health": "http://localhost:3000",
    },
  },
  build: {
    // Output directly into Express's public/ folder so port 3000 serves the app
    outDir: "../public",
    emptyOutDir: true,
  },
});
