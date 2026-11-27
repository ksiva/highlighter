import { defineConfig } from "astro/config";

// Published as a GitHub Pages project site: https://ksiva.github.io/highlighter/
export default defineConfig({
  site: "https://ksiva.github.io",
  base: "/highlighter",
  trailingSlash: "always",
  devToolbar: { enabled: false },
});
