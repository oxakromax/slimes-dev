import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  // Personal account (owns the slimes.dev zone).
  accountId: "cde82f7d9f577b9ca95db2906cfc5b57",
  worker: defineWorker({
    name: "slimes-dev",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-21",
    // Apex only. countersign.slimes.dev is a separate Worker and stays untouched.
    domains: ["slimes.dev"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
    },
  }),
});
