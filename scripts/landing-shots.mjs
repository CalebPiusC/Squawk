/** Screenshot the landing page at desktop/tablet/mobile. */
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const BASE = "http://127.0.0.1:4173/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAG = process.env.SHOT_TAG ?? "before";

const VIEWS = [
  { name: "desktop", width: 1440, height: 900, dsf: 2 },
  { name: "tablet", width: 834, height: 1112, dsf: 2 },
  { name: "mobile", width: 390, height: 844, dsf: 2 },
];

const browser = await puppeteer.launch({
  args: [...chromium.args, "--hide-scrollbars"],
  executablePath: await chromium.executablePath(),
  headless: "shell",
});
for (const v of VIEWS) {
  const page = await browser.newPage();
  await page.setViewport({ width: v.width, height: v.height, deviceScaleFactor: v.dsf });
  await page.goto(BASE, { waitUntil: "load" });
  await sleep(1200);
  await page.screenshot({ path: `/home/user/Squawk/shot-${TAG}-${v.name}-hero.png` });
  await page.screenshot({ path: `/home/user/Squawk/shot-${TAG}-${v.name}-full.png`, fullPage: true });
  await page.close();
}
await browser.close();
console.log("done", TAG);
