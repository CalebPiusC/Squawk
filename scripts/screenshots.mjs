/**
 * Capture the docs/ screenshots and demo GIF with a headless browser.
 *
 * Usage (one-off tooling — not a project dependency):
 *   npm i --no-save puppeteer-core @sparticuz/chromium world-atlas topojson-client
 *   node scripts/screenshots.mjs
 *
 * The sandbox cannot reach the map tile CDN, so requests to CARTO are
 * intercepted at the CDP layer (page AND worker targets — MapLibre fetches its
 * style inside a Web Worker) and answered with a local Natural Earth dark
 * style. Traffic is the app's labelled demo mode (?demo=1), never fake data.
 */
import { mkdir, writeFile } from "node:fs/promises";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import world from "world-atlas/countries-110m.json" with { type: "json" };
import { feature } from "topojson-client";

const BASE = process.env.SHOT_BASE ?? "http://127.0.0.1:4173";
const OUT = "docs";
const W = 1440;
const H = 900;

// Dark-matter-like style built from Natural Earth country outlines.
const countries = feature(world, world.objects.countries);
const OFFLINE_STYLE = {
  version: 8,
  name: "offline-dark-matter",
  sources: { countries: { type: "geojson", data: countries } },
  layers: [
    { id: "bg", type: "background", paint: { "background-color": "#2C353C" } },
    {
      id: "land",
      type: "fill",
      source: "countries",
      paint: { "fill-color": "#0e0e0e" },
    },
    {
      id: "borders",
      type: "line",
      source: "countries",
      paint: { "line-color": "#39434B", "line-width": 0.5, "line-opacity": 0.8 },
    },
  ],
};
const STYLE_BODY = Buffer.from(JSON.stringify(OFFLINE_STYLE)).toString("base64");
const BLOCKED = /cartocdn|adsbdb|hexdb|planespotters|airplanes\.live|adsb\.lol|1\.1\.1\.1|google/;

/** Serve the offline style and block external hosts, for one CDP target. */
async function hookTarget(target) {
  try {
    const s = await target.createCDPSession();
    s.on("Fetch.requestPaused", (e) => {
      const url = e.request.url;
      const done = (method, params) => s.send(method, params).catch(() => {});
      if (url.includes("dark-matter-gl-style/style.json")) {
        void done("Fetch.fulfillRequest", {
          requestId: e.requestId,
          responseCode: 200,
          responseHeaders: [{ name: "Content-Type", value: "application/json" }],
          body: STYLE_BODY,
        });
      } else if (BLOCKED.test(url)) {
        void done("Fetch.failRequest", { requestId: e.requestId, errorReason: "Failed" });
      } else {
        void done("Fetch.continueRequest", { requestId: e.requestId });
      }
    });
    await s.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
  } catch {
    /* target may be gone already */
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(page, path, settleMs) {
  await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded" });
  await sleep(settleMs);
}

async function clickButton(page, label) {
  await page.evaluate((text) => {
    const btn = [...document.querySelectorAll("button")].find(
      (b) => b.textContent.trim() === text
    );
    btn?.click();
  }, label);
  await sleep(2200);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await puppeteer.launch({
    args: [...chromium.args, "--hide-scrollbars"],
    executablePath: await chromium.executablePath(),
    headless: "shell",
  });
  browser.on("targetcreated", (t) => void hookTarget(t));
  for (const t of browser.targets()) await hookTarget(t);

  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 2 });
  await sleep(400); // let target hooks attach before navigating

  // 1. Globe overview with demo traffic.
  await open(page, "/app?demo=1", 5200);
  await page.screenshot({ path: `${OUT}/screenshot-globe.png` });

  // 2. Details panel for a selected plane (deep link).
  await open(page, "/app?demo=1&hex=demo0003", 5200);
  await page.screenshot({ path: `${OUT}/screenshot-details.png` });

  // 3. Lagos preset, zoomed in. The demo sim reseeds around the new
  // centre on a feed tick — give it time to populate the view.
  await open(page, "/app?demo=1", 4200);
  await clickButton(page, "Lagos");
  await sleep(7000);
  await page.screenshot({ path: `${OUT}/screenshot-lagos.png` });

  // 4. Demo GIF: frames of glide between feed updates.
  await open(page, "/app?demo=1", 4200);
  const frames = [];
  for (let i = 0; i < 12; i++) {
    frames.push(await page.screenshot({ type: "png" }));
    await sleep(420);
  }
  for (let i = 0; i < frames.length; i++) {
    await writeFile(`/tmp/shot-frame-${String(i).padStart(2, "0")}.png`, frames[i]);
  }

  await browser.close();
  console.log("screenshots written to docs/; gif frames in /tmp/shot-frame-*.png");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
