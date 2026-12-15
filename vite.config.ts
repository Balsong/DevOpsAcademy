import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
const base = process.env.VITE_BASE_PATH || "/";
if (
  !/^\/(?:[A-Za-z0-9_.-]+\/)*$/.test(base) ||
  base.split("/").includes("..")
) {
  throw new Error(
    "VITE_BASE_PATH must be an absolute directory path ending in /.",
  );
}
export default defineConfig({
  base,
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "system-design-content",
              test: /content[\\/]system-design[\\/]catalog\.json/,
            },
            {
              name: "curriculum-content",
              test: /content[\\/]curriculum[\\/]catalog\.json/,
            },
            {
              name: "react-vendor",
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
            },
            {
              name: "storage",
              test: /node_modules[\\/](dexie|dexie-react-hooks)[\\/]/,
            },
            { name: "validation", test: /node_modules[\\/]zod[\\/]/ },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "prompt",
      scope: base,
      includeAssets: ["icons/*.png", "icons/*.svg"],
      manifest: {
        name: "DevOps Academy",
        id: base,
        start_url: base,
        scope: base,
        short_name: "DevOps",
        lang: "ru",
        description: "От первых команд до инженерной практики. В своём темпе.",
        theme_color: "#274bc8",
        background_color: "#f4f6f9",
        display: "standalone",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          {
            src: "icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "icons/maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: [
          "**/*.{js,css,html,svg,png,json,ttf,webmanifest,wasm,zip}",
        ],
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
