import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://slimes.dev",
  trailingSlash: "never",
  // "/es" is es.html: no redirect to "/es/".
  build: { format: "file" },
  devToolbar: { enabled: false },
  vite: {
    plugins: [tailwindcss()],
    // three.js is one lazy chunk of its own; the warning would never go away.
    build: { chunkSizeWarningLimit: 1200, assetsInlineLimit: 0 },
  },
});
