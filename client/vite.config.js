import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    root: fileURLToPath(new URL(".", import.meta.url)),
    plugins: [react()],
    server: {
      host: "0.0.0.0",
      port: 5173,
      proxy: { "/api": "http://localhost:" + (env.PORT || 4000) },
    },
    build: {
      rollupOptions: { output: { manualChunks: { charts: ["recharts"] } } },
    },
  };
});
