import { defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  // Personal account (owns the slimes.dev zone).
  accountId: "cde82f7d9f577b9ca95db2906cfc5b57",
  // Only static files: Astro writes them to dist/ and `cf deploy dist` uploads them.
  worker: defineWorker({
    name: "slimes-dev",
    compatibilityDate: "2026-12-21",
    // Apex only. countersign.slimes.dev is a separate Worker and stays untouched.
    domains: ["slimes.dev"],
    assets: { htmlHandling: "auto-trailing-slash", notFoundHandling: "404-page" },
  }),
});
