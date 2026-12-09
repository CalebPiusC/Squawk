/**
 * Live feed provider chain (spec Sections 5.1, 5.3, 5.6):
 * airplanes.live -> adsb.lol, 8s timeouts, no custom headers,
 * failover after 3 consecutive failures, primary retried after 60s.
 */
import {
  ADSBDB_BASE,
  HEXDB_BASE,
  LIVE_PROVIDERS,
  MAX_RADIUS_NM,
  PROVIDER_RETRY_MS,
  PROVIDER_SWITCH_AFTER_FAILURES,
  REQUEST_TIMEOUT_MS,
} from "../config";
import type { Plane, ProviderId } from "../types";
import { timeoutSignal } from "./net";
import { parseAircraft } from "./parse";

/** Fetch JSON with an 8s timeout. 404 is a normal "unknown" answer, not an error. */
async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { signal: timeoutSignal(REQUEST_TIMEOUT_MS) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** Parse the readsb `ac` array, defensively. */
export function parseAcArray(json: unknown): Plane[] {
  if (json === null || typeof json !== "object") return [];
  const ac = (json as { ac?: unknown }).ac;
  if (!Array.isArray(ac)) return [];
  const planes: Plane[] = [];
  for (const raw of ac) {
    const p = parseAircraft(raw);
    if (p) planes.push(p);
  }
  return planes;
}

// ---------- provider failover state ----------
let activeIdx = 0; // index into LIVE_PROVIDERS
let consecutiveFailures = 0;
let primaryBlockedUntil = 0;
/** Spec 5.7: set once the serverless proxy works; used for every later call. */
let proxyMode = false;

const PROXY_ENDPOINT = "/api/flights";

/** GET via the §5.7 serverless proxy. 404 is a normal "unknown" answer. */
async function getJsonViaProxy(search: string): Promise<unknown> {
  const res = await fetch(`${PROXY_ENDPOINT}${search}`, {
    signal: timeoutSignal(REQUEST_TIMEOUT_MS),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`proxy HTTP ${res.status}`);
  return res.json();
}

/** Point query through the proxy, trying both providers in order. */
async function fetchAreaViaProxy(
  lat: number,
  lon: number,
  r: number
): Promise<FeedResult> {
  let lastError: unknown = null;
  for (let idx = 0; idx < LIVE_PROVIDERS.length; idx++) {
    try {
      const json = await getJsonViaProxy(
        `?p=${idx}&lat=${lat}&lon=${lon}&radius=${r}`
      );
      noteSuccess(idx);
      return { planes: parseAcArray(json), provider: LIVE_PROVIDERS[idx].id };
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("proxy unavailable");
}

/** Pick the provider for this attempt. */
function pickProvider(): number {
  if (activeIdx === 1 && Date.now() >= primaryBlockedUntil) return 0; // retry primary
  return activeIdx;
}

function noteFailure(idx: number): void {
  if (idx === 0) {
    consecutiveFailures += 1;
    if (consecutiveFailures >= PROVIDER_SWITCH_AFTER_FAILURES) {
      activeIdx = 1;
      consecutiveFailures = 0;
      primaryBlockedUntil = Date.now() + PROVIDER_RETRY_MS;
    }
  } else {
    primaryBlockedUntil = Date.now() + PROVIDER_RETRY_MS;
  }
}

function noteSuccess(idx: number): void {
  consecutiveFailures = 0;
  activeIdx = idx;
}

export interface FeedResult {
  planes: Plane[];
  provider: ProviderId;
}

/** Area query, e.g. /v2/point/{lat}/{lon}/{radiusNm}. Radius capped at 250 nm. */
export async function fetchLiveArea(
  lat: number,
  lon: number,
  radiusNm: number
): Promise<FeedResult> {
  const r = Math.min(MAX_RADIUS_NM, Math.max(1, Math.ceil(radiusNm)));
  if (proxyMode) return fetchAreaViaProxy(lat, lon, r);
  const idx = pickProvider();
  const provider = LIVE_PROVIDERS[idx];
  try {
    const json = await getJson(`${provider.base}/point/${lat}/${lon}/${r}`);
    noteSuccess(idx);
    return { planes: parseAcArray(json), provider: provider.id };
  } catch (e) {
    noteFailure(idx);
    // Spec 5.7: if the browser cannot reach the providers directly (CORS,
    // bot challenges, DNS/extension filtering), switch to the same-origin
    // serverless proxy and keep it for later rounds.
    const viaProxy = await fetchAreaViaProxy(lat, lon, r).catch(() => null);
    if (viaProxy) {
      proxyMode = true;
      return viaProxy;
    }
    throw e;
  }
}

// ---------- single-aircraft lookups (search and deep links) ----------

type LookupKind = "callsign" | "reg" | "hex";

function lookupPath(kind: LookupKind, value: string): string {
  return `/${kind}/${encodeURIComponent(value)}`;
}

async function lookupViaProxy(kind: LookupKind, value: string): Promise<Plane[]> {
  for (let idx = 0; idx < LIVE_PROVIDERS.length; idx++) {
    try {
      const json = await getJsonViaProxy(
        `?p=${idx}&kind=${kind}&value=${encodeURIComponent(value)}`
      );
      const planes = parseAcArray(json);
      if (planes.length > 0) return planes;
    } catch {
      // try the next provider
    }
  }
  return [];
}

async function lookup(kind: LookupKind, value: string): Promise<Plane[]> {
  if (proxyMode) return lookupViaProxy(kind, value);
  let hadError = false;
  for (const provider of LIVE_PROVIDERS) {
    try {
      const json = await getJson(`${provider.base}${lookupPath(kind, value)}`);
      const planes = parseAcArray(json);
      if (planes.length > 0) return planes;
    } catch {
      hadError = true;
    }
  }
  if (hadError) {
    // Spec 5.7 safety net for search/deep links as well.
    const viaProxy = await lookupViaProxy(kind, value);
    if (viaProxy.length > 0) {
      proxyMode = true;
      return viaProxy;
    }
  }
  return [];
}

export function searchByCallsign(callsign: string): Promise<Plane[]> {
  return lookup("callsign", callsign);
}

export function searchByReg(reg: string): Promise<Plane[]> {
  return lookup("reg", reg);
}

export function searchByHex(hex: string): Promise<Plane[]> {
  return lookup("hex", hex.toLowerCase());
}

/**
 * Search by callsign, then registration, then hex (6 hex chars only).
 * Returns the planes of the first lookup that matched (spec Section 6.7).
 */
export async function searchPlane(query: string): Promise<Plane[]> {
  const q = query.trim();
  if (q === "") return [];
  const byCallsign = await searchByCallsign(q);
  if (byCallsign.length > 0) return byCallsign;
  const byReg = await searchByReg(q);
  if (byReg.length > 0) return byReg;
  if (/^[0-9a-fA-F]{6}$/.test(q)) {
    return searchByHex(q);
  }
  return [];
}

/** Look up one aircraft's callsign, used by search + ?hex= deep links. */
export function lookupHex(hex: string): Promise<Plane[]> {
  return searchByHex(hex);
}

// ---------- detail endpoint helpers (used by lookups.ts) ----------

/** Generic GET for detail providers (adsbdb, hexdb). 404 returns null. */
export function fetchDetail(url: string): Promise<unknown> {
  return getJson(url);
}

export const DETAIL_BASES = { ADSBDB_BASE, HEXDB_BASE } as const;
