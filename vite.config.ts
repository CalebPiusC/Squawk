import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { APP_NAME } from "./src/config.ts";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // PWA: manifest + service worker (spec Section 10). The app shell caches;
    // live data and lookups are never served from the cache (NetworkOnly).
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "icon.svg", "apple-touch-icon-180x180.png"],
      manifest: {
        name: `${APP_NAME} - Live Flight Tracker`,
        short_name: APP_NAME,
        description: "Live aircraft on a 3D globe",
        start_url: "/app",
        scope: "/",
        display: "standalone",
        orientation: "any",
        background_color: "#0B0D0A",
        theme_color: "#0B0D0A",
        icons: [
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
          {
            src: "maskable-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        navigateFallback: "/index.html",
        runtimeCaching: [
          {
            // Live feeds and detail lookups: always network (polite, fresh).
            urlPattern:
              /^https:\/\/api\.(airplanes\.live|adsb\.lol|adsbdb\.com|hexdb\.io|planespotters\.net)\/.*/,
            handler: "NetworkOnly",
          },
          {
            // Map tiles: cache for smooth offline shell.
            urlPattern: /^https:\/\/[a-d]?\.?basemaps\.cartocdn\.com\/.*/,
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "map-tiles",
              expiration: { maxEntries: 300, maxAgeSeconds: 7 * 86400 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Hot-linked photos: browser cache only (never re-hosted).
            urlPattern: ({ request }: { request: Request }) =>
              request.destination === "image",
            handler: "CacheFirst",
            options: {
              cacheName: "photos",
              expiration: { maxEntries: 100, maxAgeSeconds: 7 * 86400 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  build: {
    target: "es2022",
  },
  server: {
    host: "0.0.0.0",
    allowedHosts: true,
  },
  preview: {
    host: "0.0.0.0",
    allowedHosts: true,
  },
});
