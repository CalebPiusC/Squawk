/** App-wide configuration. The name lives here so it can be renamed in seconds. */
export const APP_NAME = "Squawk";
export const APP_TAGLINE = "Live flights on a 3D globe";
export const APP_VERSION = "0.1.0";
export const GITHUB_URL = "https://github.com/CalebPiusC/Squawk";

/** Live ADS-B feed providers, in failover order. No API keys. */
export const LIVE_PROVIDERS = [
  { id: "airplaneslive" as const, base: "https://api.airplanes.live/v2" },
  { id: "adsblol" as const, base: "https://api.adsb.lol/v2" },
];

/** Detail lookups (aircraft info, route). */
export const ADSBDB_BASE = "https://api.adsbdb.com/v0";
export const HEXDB_BASE = "https://hexdb.io/api/v1";

/** Photo lookup. */
export const PLANESPOTTERS_BASE = "https://api.planespotters.net/pub";

/** Politeness rules (Section 5.6): never poll faster than 5s, default 10s. */
export const POLL_INTERVAL_MS = 10_000;
export const MIN_POLL_INTERVAL_MS = 5_000;
export const REQUEST_TIMEOUT_MS = 8_000;
export const STAGGER_MS = 300;
export const BACKOFF_STEPS_MS = [10_000, 20_000, 40_000, 80_000, 120_000];
export const PROVIDER_SWITCH_AFTER_FAILURES = 3;
export const PROVIDER_RETRY_MS = 60_000;

/** Feed caps. */
export const MAX_RADIUS_NM = 250;
export const MAX_PLANES = 1500;

/** Map. */
export const MAP_STYLE_URL = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";
export const DEFAULT_CENTER: [number, number] = [8, 50]; // [lon, lat] — Europe
export const DEFAULT_ZOOM = 4.6;
export const INTRO_ZOOM = 1.5;

/** Viewport fetch rules (Section 6.3). */
export const ZOOM_FETCH_SINGLE = 6;
export const ZOOM_FETCH_MIN = 4;

/** Deep links use ?hex=. */
export const HEX_PARAM = "hex";

/** City presets (spec Section 6.9): name + lat/lon. */
export const CITIES: Array<{ name: string; lat: number; lon: number }> = [
  { name: "Lagos", lat: 6.58, lon: 3.32 },
  { name: "Abuja", lat: 9.0, lon: 7.26 },
  { name: "London", lat: 51.47, lon: -0.45 },
  { name: "New York", lat: 40.64, lon: -73.78 },
  { name: "Dubai", lat: 25.25, lon: 55.36 },
  { name: "Singapore", lat: 1.36, lon: 103.99 },
  { name: "Atlanta", lat: 33.64, lon: -84.43 },
  { name: "Frankfurt", lat: 50.04, lon: 8.56 },
];
