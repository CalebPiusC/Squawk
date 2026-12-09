/**
 * Unit conversion, compass letters, relative time and squawk meanings
 * (spec Sections 2, 6.6, 19 — show "seconds ago", never absolute local time).
 */
import type { Units } from "../types";

const FT_TO_M = 0.3048;
const KT_TO_KMH = 1.852;
const NM_TO_KM = 1.852;

export function formatAltitude(
  altFt: number | null | undefined,
  onGround: boolean,
  units: Units
): string {
  if (onGround) return "On ground";
  if (altFt === null || altFt === undefined) return "—";
  if (units === "metric") {
    return `${Math.round(altFt * FT_TO_M).toLocaleString("en-US")} m`;
  }
  return `${Math.round(altFt).toLocaleString("en-US")} ft`;
}

export function formatSpeed(gsKt: number | undefined, units: Units): string {
  if (gsKt === undefined) return "—";
  if (units === "metric") {
    return `${Math.round(gsKt * KT_TO_KMH).toLocaleString("en-US")} km/h`;
  }
  return `${Math.round(gsKt).toLocaleString("en-US")} kt`;
}

export function formatDistance(nm: number, units: Units): string {
  if (units === "metric") {
    return `${(nm * NM_TO_KM).toFixed(1)} km`;
  }
  return `${nm.toFixed(1)} nm`;
}

/** Vertical rate as text with a sign; the panel adds up/down arrow icons. */
export function formatVerticalRate(
  vsFpm: number | undefined,
  units: Units
): { text: string; dir: "up" | "down" | "level" } {
  if (vsFpm === undefined || vsFpm === 0) return { text: "—", dir: "level" };
  const dir: "up" | "down" = vsFpm > 0 ? "up" : "down";
  const abs = Math.abs(vsFpm);
  if (units === "metric") {
    const mpm = abs * FT_TO_M;
    return { text: `${mpm >= 10 ? Math.round(mpm) : mpm.toFixed(1)} m/min`, dir };
  }
  return { text: `${Math.round(abs).toLocaleString("en-US")} ft/min`, dir };
}

const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

export function compassLetters(deg: number): string {
  const idx = Math.round(((deg % 360) + 360) % 360 / 45) % 8;
  return COMPASS[idx];
}

export function formatHeading(track: number | undefined): string {
  if (track === undefined) return "—";
  return `${Math.round(track)}° ${compassLetters(track)}`;
}

/** Freshness as relative time. */
export function formatAge(seconds: number | undefined): string {
  if (seconds === undefined || seconds < 0) return "—";
  if (seconds < 2) return "just now";
  if (seconds < 120) return `${Math.round(seconds)}s ago`;
  const min = Math.round(seconds / 60);
  return `${min}m ago`;
}

/** Meaning of notable squawk codes (spec Section 5.2). */
export function squawkMeaning(code: string | undefined): string | undefined {
  switch (code) {
    case "7500":
      return "Hijack";
    case "7600":
      return "Radio failure";
    case "7700":
      return "Emergency";
    default:
      return undefined;
  }
}
