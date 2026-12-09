// scripts/check-apis.mjs  (run: node scripts/check-apis.mjs)
// First task of the build: confirm each free endpoint still answers (spec Section 5.8).
// Node ignores CORS, so also test one live call from the running app in the browser.

const tests = [
  ["airplanes.live point", "https://api.airplanes.live/v2/point/51.47/-0.45/50"],
  ["adsb.lol point", "https://api.adsb.lol/v2/point/51.47/-0.45/50"],
  ["adsbdb callsign", "https://api.adsbdb.com/v0/callsign/BAW123"],
  ["adsbdb aircraft", "https://api.adsbdb.com/v0/aircraft/400A0B"],
  ["hexdb aircraft", "https://hexdb.io/api/v1/aircraft/GABCD"],
  ["hexdb route", "https://hexdb.io/api/v1/route/callsign/BAW123"],
  ["planespotters hex", "https://api.planespotters.net/pub/photos/hex/400A0B"],
  ["carto style", "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"],
];

let failures = 0;

for (const [name, url] of tests) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const j = await r.json().catch(() => null);
    const keys = j && typeof j === "object" ? Object.keys(j).slice(0, 6).join(",") : "no json";
    console.log(name.padEnd(22), r.status, keys);
    if (!r.ok && r.status !== 404) failures++;
  } catch (e) {
    failures++;
    console.log(name.padEnd(22), "FAILED", String(e));
  }
}

console.log(failures === 0 ? "\nAll endpoints reachable." : `\n${failures} endpoint(s) failed.`);
