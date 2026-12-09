/**
 * Compose docs/preview.png (1280x640) — the README hero card and the exact
 * GitHub social-preview size. Renders an HTML card with the app's own fonts
 * (Space Grotesk / JetBrains Mono) and the globe screenshot, then captures it
 * with the same headless Chromium as screenshots.mjs:
 *
 *   npm i --no-save puppeteer-core @sparticuz/chromium
 *   node scripts/preview.mjs
 */
import { readFile } from "node:fs/promises";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const W = 1280;
const H = 640;

const dataUri = (path, mime) =>
  readFile(path).then((buf) => `data:${mime};base64,${buf.toString("base64")}`);

const [font500, font700, mono400, icon, shot] = await Promise.all([
  dataUri("node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-500-normal.woff2", "font/woff2"),
  dataUri("node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff2", "font/woff2"),
  dataUri("node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2", "font/woff2"),
  dataUri("public/pwa-512x512.png", "image/png"),
  dataUri("docs/screenshot-globe.png", "image/png"),
]);

const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  @font-face { font-family: "Space Grotesk"; font-weight: 500; src: url(${font500}) format("woff2"); }
  @font-face { font-family: "Space Grotesk"; font-weight: 700; src: url(${font700}) format("woff2"); }
  @font-face { font-family: "JetBrains Mono"; font-weight: 400; src: url(${mono400}) format("woff2"); }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    width: ${W}px; height: ${H}px; overflow: hidden; position: relative;
    background: #0B0D0A;
    font-family: "Space Grotesk", sans-serif; color: #E8EBE4;
    background-image:
      repeating-linear-gradient(0deg, rgba(200,255,61,0.05) 0 1px, transparent 1px 48px),
      repeating-linear-gradient(90deg, rgba(200,255,61,0.05) 0 1px, transparent 1px 48px);
  }
  .shot {
    position: absolute; right: -40px; top: -205px; width: 950px; height: 905px;
    object-fit: cover; object-position: 32% 50%;
    -webkit-mask-image: linear-gradient(to right, transparent 0, black 40%);
    mask-image: linear-gradient(to right, transparent 0, black 40%);
    opacity: 0.92;
  }
  .card { position: absolute; left: 72px; top: 96px; width: 560px; }
  .icon {
    width: 112px; height: 112px; border-radius: 26px;
    border: 1px solid rgba(200,255,61,0.35);
    box-shadow: 0 12px 40px rgba(200,255,61,0.12);
    display: block;
  }
  h1 { font-size: 66px; font-weight: 700; letter-spacing: -1.5px; margin-top: 28px; line-height: 1; }
  .rule { width: 64px; height: 5px; border-radius: 3px; background: #C8FF3D; margin: 22px 0; }
  .tag { font-size: 21px; font-weight: 500; line-height: 1.5; color: #8A9082; max-width: 470px; }
  .tag b { color: #E8EBE4; font-weight: 500; }
  .meta {
    margin-top: 26px; font-family: "JetBrains Mono", monospace; font-size: 13px;
    color: #C8FF3D; letter-spacing: 0.4px;
  }
</style></head>
<body>
  <img class="shot" src="${shot}" alt="" />
  <div class="card">
    <img class="icon" src="${icon}" alt="" />
    <h1>Squawk</h1>
    <div class="rule"></div>
    <p class="tag"><b>Free, installable live flight tracker</b> on a dark 3D globe — real aircraft every 10 seconds, no API keys, no accounts.</p>
    <p class="meta">10s updates · 250 nm radius · installable PWA · zero cost</p>
  </div>
</body></html>`;

const browser = await puppeteer.launch({
  args: [...chromium.args, "--hide-scrollbars"],
  executablePath: await chromium.executablePath(),
  headless: "shell",
});
const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 2 });
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: "docs/preview.png", clip: { x: 0, y: 0, width: W, height: H } });
await browser.close();
console.log("docs/preview.png written");
