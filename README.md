<p align="center">
  <img src="public/icon.svg" width="88" alt="Squawk app icon" />
</p>

<h1 align="center">Squawk</h1>

<p align="center">
  <strong>Free, installable live flight tracker on a dark 3D globe.</strong><br />
  See planes in real time, tap any aircraft for its route, details and photo.<br />
  Built as a portfolio project: zero cost, no API keys, no accounts, no backend.
</p>

<p align="center">
  <a href="https://squawk-ruddy.vercel.app"><strong>Live demo</strong></a>
  &nbsp;·&nbsp;
  <a href="https://squawk-ruddy.vercel.app/app"><strong>Live map</strong></a>
</p>

<p align="center">
  <img src="docs/preview.png" alt="Squawk preview — live aircraft on a dark 3D globe" width="820" />
</p>

![Globe overview](docs/screenshot-globe.png)

> More media in [`docs/`](docs/): `screenshot-details.png`, `screenshot-lagos.png`, `demo.gif`. Captured in demo mode (`/app?demo=1`) — see [docs/README.md](docs/README.md) for details and how to retake them.

## Features

- **Live aircraft on a 3D globe** — dark MapLibre globe with a lime wireframe graticule, altitude-coloured plane icons that rotate to their heading and glide smoothly between updates (dead reckoning).
- **Tap a plane** — live stats instantly, then aircraft type, owner, route with a great-circle progress bar, and an airframe photo with photographer credit (silhouette fallback when no photo exists).
- **Search** — by callsign (`UAL12`), registration (`5N-ABC`) or 6-character hex, with deep links (`/app?hex=a1b2c3`) and share.
- **Filters** — Airliners, light and small, helicopters, military, emergency; ground traffic toggle. Emergency squawks (7500/7600/7700) raise a red banner and a pulsing ring.
- **Near me + city presets** — Lagos, Abuja, London, New York, Dubai, Singapore, Atlanta, Frankfurt.
- **Installable PWA** — add to your home screen on Android Chrome (iOS: Share → Add to Home Screen); offline app shell with a clear banner; light on data and JS.
- **Aviation units by default** (ft, kt, nm) with a metric toggle, persisted.

## How it works

The browser polls open ADS-B feeds (community receiver networks) for the area you are looking at — one request per 10 seconds, up to a 250 nm radius, paused while the tab is hidden. Positions are parsed defensively, capped at 1 500 rendered planes, and pushed straight to a single GeoJSON map source once per second. Between polls each airborne plane is extrapolated along its heading and speed so it glides instead of jumping; the next poll replaces the guess with the real fix. Tapping a plane triggers small lookups against free community databases for its type, route and photo, with layered fallbacks and caches.

## Tech stack

Vite · React · TypeScript (strict) · MapLibre GL JS (globe projection) · Zustand · vite-plugin-pwa · self-hosted Space Grotesk + JetBrains Mono. One global CSS design system — no UI kit, no backend.

## Run locally

```bash
npm install
npm run dev          # dev server
npm run build        # tsc + production build
npm run preview      # serve the production build
npm run check-apis   # verify the free data endpoints are alive
npm run lint         # eslint
npm run icons        # regenerate PWA icons from public/icon.svg
```

## Data sources and credits

| Data | Source | Notes |
| --- | --- | --- |
| Live aircraft positions | [airplanes.live](https://airplanes.live) and [adsb.lol](https://adsb.lol) | Open community ADS-B networks. adsb.lol data is **ODbL** licensed — credit required. |
| Aircraft and route details | [adsbdb.com](https://www.adsbdb.com), [hexdb.io](https://hexdb.io) | Community databases. |
| Aircraft photos | [Planespotters.net](https://www.planespotters.net), airport-data.com | Photos belong to their photographers — credited under every photo. |
| Base map | CARTO and OpenStreetMap contributors | Free for non-commercial use; credit stays visible in the app. |
| Plane icon | Material Design Icons | Apache License 2.0. |

**Always visible in the app footer:**
> Live data: airplanes.live, adsb.lol (ODbL). Details: adsbdb, hexdb.io. Photos: Planespotters.net, airport-data.com. Map: © CARTO, © OpenStreetMap contributors. Not for navigation.

## Known limitations

- Community receiver coverage varies: thinner over parts of Africa, oceans and remote areas.
- Route data is looked up from the callsign — often missing for private, military and cargo flights, and occasionally wrong.
- Some aircraft are not shown publicly (blocked or unregistered ICAO addresses).
- Free APIs may rate-limit under heavy use; the app backs off and fails over between providers automatically.
- The hexdb.io image endpoint is not used (no documented stable URL), so photos come from Planespotters.net and airport-data.com before falling back to a silhouette.

## Not for navigation

Squawk is an enthusiast tool. It is **not for navigation or safety use** — data may be incomplete, delayed or wrong.

## License

The code is **MIT** — see [LICENSE](LICENSE). The data and photos remain under their providers' terms (some are non-commercial, e.g. the CARTO basemap and ODbL feeds); re-check those terms before adding ads or payments.

## Roadmap

- Globe showcase view with glowing busiest routes (Globe.gl, lazy-loaded).
- Airport pins with tap-to-see nearby traffic.
- Altitude/speed mini chart for the selected plane (last 40 points).
- Share image card for a selected plane.
- Dark/light map style switch.
- More Vitest tests + GitHub Actions (lint, typecheck, build on push).

## Deployment checklist

1. Push `main` to a public GitHub repo; add topics: `aviation`, `flight-tracker`, `maplibre`, `pwa`, `react`, `typescript`, `ads-b`.
2. Vercel → Add New → Project → import the repo. Framework preset **Vite**, build `npm run build`, output `dist`, no env vars. Deploy.
3. Open the `.vercel.app` URL on Android Chrome → menu → **Install app**.
4. Verify: planes move, tap shows details, search works, airplane mode shows the offline banner.
5. Take 3 screenshots (globe overview, plane details with photo, Lagos preset) + a 10–15 s screen recording → GIF → drop them into `docs/` and this README.
6. Paste the live URL above and into the repo About section and your portfolio.
