// @ts-check
import { readFileSync } from "node:fs";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, fontProviders } from "astro/config";
import sonokai from "./src/code/sonokai.json" with { type: "json" };

// Copied from editors/textmate/ in the ouro repo, which generates it. Copy it again when the syntax changes.
// Read rather than imported, because the type TypeScript infers for the JSON doesn't fit Shiki's grammar type.
const ouro = JSON.parse(readFileSync(new URL("./src/code/ouro.tmLanguage.json", import.meta.url), "utf8"));

export default defineConfig({
  site: "https://houstonlabs.co",
  integrations: [react(), sitemap()],
  vite: { plugins: [tailwindcss()] },
  prefetch: { prefetchAll: true },
  markdown: {
    // Shiki matches a code fence's language to the grammar's name, and is case-sensitive.
    shikiConfig: { langs: [{ ...ouro, name: "ouro" }], theme: { ...sonokai, type: "dark" } },
  },
  // Downloaded at build time and served from our own domain.
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Jost",
      cssVariable: "--font-jost",
      weights: ["400 600"],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["Futura", "Century Gothic", "sans-serif"],
    },
    {
      provider: fontProviders.google(),
      name: "Libre Caslon Condensed",
      cssVariable: "--font-caslon",
      weights: ["400 700"],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["Times New Roman", "serif"],
    },
    {
      provider: fontProviders.google(),
      name: "Gentium Book Plus",
      cssVariable: "--font-gentium",
      weights: [400],
      styles: ["normal", "italic"],
      fallbacks: ["Times New Roman", "serif"],
      // Only ever sets the pronunciation under the wordmark.
      options: { experimental: { glyphs: ["(HOW-stən)"] } },
      // Browsers take a line's baseline from the first font with a space in it, which here is the fallback.
      // Resizing the fallback would move the text.
      optimizedFallbacks: false,
    },
  ],
});
