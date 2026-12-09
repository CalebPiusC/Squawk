# docs/

Media assets for the README (deployment checklist step 5):

| File | What it shows |
| --- | --- |
| `preview.png` | README hero card / GitHub social preview (1280×640), composed by `scripts/preview.mjs` |
| `screenshot-globe.png` | Globe overview with traffic and the altitude legend |
| `screenshot-details.png` | Plane details panel (DLH121, emergency state, live stats) |
| `screenshot-lagos.png` | Lagos city preset view |
| `demo.gif` | Short clip of traffic moving between feed updates |

The screenshots were captured with `scripts/screenshots.mjs` in the app's
labelled **demo mode** (simulated aircraft, banner visible) — the capture
sandbox has no access to the live feeds or map tiles, so the basemap in these
images is a Natural Earth outline rather than the production CARTO tiles.
Retake them against the live app (`npm i --no-save puppeteer-core
@sparticuz/chromium world-atlas topojson-client && node scripts/screenshots.mjs`,
or by hand) whenever the visuals change.

`screenshots.mjs` drives a headless Chromium; it intercepts map-style requests
and serves a local dark style so the script also works without internet.
`preview.mjs` composes the hero card (`preview.png`) from the app's own fonts,
the icon and `screenshot-globe.png` — regenerate it after visual changes.
`preview.png` is 1280×640, the exact GitHub social-preview size (repo
Settings → General → Social preview → Upload an image).
