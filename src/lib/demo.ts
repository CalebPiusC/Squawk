/**
 * Simulated traffic for demo mode: plausible synthetic aircraft around the
 * current view so the app can be exercised (and screenshotted) when the live
 * feeds are unreachable. Clearly labelled in the UI — never presented as live.
 */
import type { Map as MLMap } from "maplibre-gl";
import type { Plane } from "../types";

interface LatLon {
  lat: number;
  lng: number;
}

const TICK_S = 10; // matches POLL_INTERVAL_MS
const SIM_RADIUS_DEG = 2.5;
const RESPAWN_DEG = 6;

const PREFIXES = ["SKW", "UAL", "BAW", "DLH", "AFR", "UAE", "QTR", "ETH", "KLM", "RJA", "VIR", "THY"];
const TYPES: Array<{ type: string; category: string }> = [
  { type: "B738", category: "A3" },
  { type: "A320", category: "A3" },
  { type: "A21N", category: "A3" },
  { type: "B77W", category: "A5" },
  { type: "A359", category: "A5" },
  { type: "E195", category: "A3" },
  { type: "AT76", category: "A2" },
  { type: "C172", category: "A1" },
  { type: "H60", category: "A7" },
];

interface Sim {
  planes: Plane[];
  center: LatLon;
}

const sim: Sim = { planes: [], center: { lat: 0, lng: 0 } };

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function makePlane(i: number, center: LatLon): Plane {
  const t = TYPES[i % TYPES.length];
  const onGround = i % 9 === 0;
  const military = i % 12 === 0;
  const emergency = i === 3;
  const altFt = onGround ? null : Math.round(rand(3, 43)) * 1000;
  return {
    hex: `demo${String(i).padStart(4, "0")}`,
    callsign: `${PREFIXES[i % PREFIXES.length]}${100 + i * 7}`,
    reg: `N${100 + i}D`,
    type: t.type,
    category: t.category,
    lat: center.lat + rand(-SIM_RADIUS_DEG, SIM_RADIUS_DEG),
    lon: center.lng + rand(-SIM_RADIUS_DEG * 1.4, SIM_RADIUS_DEG * 1.4),
    onGround,
    altFt,
    gsKt: onGround ? 0 : Math.round(rand(140, 520)),
    track: Math.round(rand(0, 359)),
    vsFpm: onGround ? 0 : Math.round(rand(-8, 8)) * 100,
    squawk: emergency ? "7700" : `${1200 + (i % 7) * 11}`,
    military,
    emergency,
    seenPosSec: 0,
    fetchedAt: Date.now(),
  };
}

function seed(center: LatLon): void {
  sim.center = center;
  sim.planes = Array.from({ length: 36 }, (_, i) => makePlane(i, center));
}

/** Advance the simulation one feed tick and return a fresh snapshot. */
export function demoTick(map: MLMap): Plane[] {
  const center = map.getCenter();
  const dLat = Math.abs(center.lat - sim.center.lat);
  const dLon = Math.abs(center.lng - sim.center.lng);
  if (sim.planes.length === 0 || dLat > 4 || dLon > 4) {
    seed(center);
  }

  const now = Date.now();
  for (let i = 0; i < sim.planes.length; i++) {
    const p = sim.planes[i];
    if (p.onGround) {
      sim.planes[i] = { ...p, seenPosSec: 0, fetchedAt: now };
      continue;
    }
    // Advance along track; 1 kt = 1 nm/h.
    const distNm = ((p.gsKt ?? 300) * TICK_S) / 3600;
    const rad = ((p.track ?? 0) * Math.PI) / 180;
    const lat = p.lat + (distNm / 60) * Math.cos(rad);
    const lon =
      p.lon + ((distNm / 60) * Math.sin(rad)) / Math.max(0.2, Math.cos((p.lat * Math.PI) / 180));
    let altFt = p.altFt;
    if (Math.random() < 0.15) {
      altFt = Math.min(45000, Math.max(1000, (altFt ?? 10000) + (Math.random() < 0.5 ? -1 : 1) * 1000));
    }
    const far =
      Math.abs(lat - sim.center.lat) > RESPAWN_DEG ||
      Math.abs(lon - sim.center.lng) > RESPAWN_DEG;
    if (far) {
      sim.planes[i] = makePlane(i, sim.center);
      continue;
    }
    sim.planes[i] = {
      ...p,
      lat,
      lon,
      altFt,
      track: (p.track ?? 0) + rand(-1.5, 1.5),
      seenPosSec: 0,
      fetchedAt: now,
    };
  }
  return sim.planes.map((p) => ({ ...p }));
}
