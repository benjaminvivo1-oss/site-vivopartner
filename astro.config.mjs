import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://vivopartner.com",
  trailingSlash: "always",
  build: { format: "directory", inlineStylesheets: "auto" },
  // pages suivantes chargées dès le survol d'un lien : navigation quasi instantanée
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
  integrations: [sitemap()],
});
