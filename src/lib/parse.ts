/**
 * Defensive parser for readsb-format aircraft objects (spec Sections 5.2, 7).
 * Every field may be missing; a failed parse must never crash the app.
 */
import type { Plane } from "../types";

/** Emergency transponder codes. */
const EMERGENCY_SQUAWKS = new Set(["7500", "7600", "7700"]);

function toNum(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function toStr(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
}

/** Normalise a squawk code to a 4-character string (e.g. "7500"), or undefined. */
function toSquawk(v: unknown): string | undefined {
  if (typeof v === "number" && Number.isFinite(v)) return String(Math.round(v));
  if (typeof v === "string") {
    const s = v.trim();
    return s === "" ? undefined : s;
  }
  return undefined;
}

/**
 * Parse one raw `ac` entry into a Plane.
 * Returns null when lat/lon are missing/non-numeric or the hex id is absent.
 */
export function parseAircraft(raw: unknown): Plane | null {
  if (raw === null || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;

  const hex = toStr(r.hex)?.toLowerCase();
  if (!hex) return null;

  const lat = toNum(r.lat);
  const lon = toNum(r.lon);
  if (lat === null || lon === null) return null;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;

  const onGround = r.alt_baro === "ground";
  const altFt = onGround ? null : toNum(r.alt_baro);

  const squawk = toSquawk(r.squawk);
  const emergency = squawk !== undefined && EMERGENCY_SQUAWKS.has(squawk);
  const dbFlags = toNum(r.dbFlags) ?? 0;

  return {
    hex,
    callsign: toStr(r.flight) ?? "",
    reg: toStr(r.r),
    type: toStr(r.t),
    category: toStr(r.category),
    lat,
    lon,
    onGround,
    altFt,
    gsKt: toNum(r.gs) ?? undefined,
    track: toNum(r.track) ?? undefined,
    vsFpm: toNum(r.baro_rate) ?? undefined,
    squawk,
    military: (dbFlags & 1) === 1,
    emergency,
    seenPosSec: toNum(r.seen_pos) ?? 0,
    fetchedAt: Date.now(),
  };
}
