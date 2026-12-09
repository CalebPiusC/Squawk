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
  const idx = pickProvider();
  const provider = LIVE_PROVIDERS[idx];
  try {
    const json = await getJson(`${provider.base}/point/${lat}/${lon}/${r}`);
    noteSuccess(idx);
    return { planes: parseAcArray(json), provider: provider.id };
  } catch (e) {
    noteFailure(idx);
    throw e;
  }
}

// ---------- single-aircraft lookups (search and deep links) ----------

async function lookup(path: string): Promise<Plane[]> {
  for (const provider of LIVE_PROVIDERS) {
    try {
      const json = await getJson(`${provider.base}${path}`);
      const planes = parseAcArray(json);
      if (planes.length > 0) return planes;
    } catch {
      // try the next provider
    }
  }
  return [];
}

export function searchByCallsign(callsign: string): Promise<Plane[]> {
  return lookup(`/callsign/${encodeURIComponent(callsign)}`);
}

export function searchByReg(reg: string): Promise<Plane[]> {
  return lookup(`/reg/${encodeURIComponent(reg)}`);
}

export function searchByHex(hex: string): Promise<Plane[]> {
  return lookup(`/hex/${encodeURIComponent(hex.toLowerCase())}`);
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
