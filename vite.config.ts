// @lovable.dev/vite-tanstack-config already includes the required Vite and TanStack plugins.
// Keep using this wrapper; do not register duplicate plugins manually.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  // GitHub Pages serves this project under /push-to-talk-radio/.
  vite: {
    base: "/push-to-talk-radio/",
  },
  tanstackStart: {
    // Publish a static SPA shell; Supabase Realtime and Storage remain browser-side services.
    spa: {
      enabled: true,
    },
    // Preserve the project's existing SSR error wrapper for the build pipeline.
    server: { entry: "server" },
  },
});
