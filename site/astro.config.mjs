// @ts-check
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, fontProviders } from "astro/config";

export default defineConfig({
  site: "https://houstonlabs.co",
  integrations: [react(), sitemap()],
  vite: { plugins: [tailwindcss()] },
  prefetch: { prefetchAll: true },
  markdown: { syntaxHighlight: false },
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
