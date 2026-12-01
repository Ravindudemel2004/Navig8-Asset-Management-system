import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Keep one source of truth for local configuration. Vite otherwise only
  // looks in frontend/, which made development silently start the mock API
  // even when the repository .env configured the live backend.
  envDir: "..",
  server: {
    proxy: {
      "/api": "http://127.0.0.1:8000",
      "/media": "http://127.0.0.1:8000",
    },
  },
});
