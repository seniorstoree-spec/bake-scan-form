import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
  build: {
    rollupOptions: {
      output: {
        // Keep the framework and the data client in their own long-lived chunks so a
        // new build does not force a phone to download them again. Everything else
        // (charts included) stays with the screen that imports it, so opening the
        // app never pulls the report libraries.
        manualChunks(id: string) {
          if (!id.includes("node_modules")) return;
          if (id.includes("/@supabase/") || id.includes("iceberg-js")) return "vendor-supabase";
          if (
            id.includes("/react-dom/") ||
            id.includes("/react/") ||
            id.includes("/scheduler/") ||
            id.includes("/react-router") ||
            id.includes("/@remix-run/")
          ) {
            return "vendor-react";
          }
          return;
        },
      },
    },
  },
}));
