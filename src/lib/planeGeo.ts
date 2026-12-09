/**
 * Plane list -> GeoJSON for the map source, with dead reckoning between
 * polls (spec Section 6.4). Pure and testable — no React, no MapLibre.
 */
import type { Feature, FeatureCollection, Point } from "geojson";
import type { Plane } from "../types";
import { deadReckon } from "./geo";

/** Maximum extrapolation past the last fix, in seconds (spec Section 6.4). */
export const MAX_EXTRAPOLATION_SEC = 30;

export interface PlaneProps {
  hex: string;
  callsign: string;
  track: number;
  altFt: number | null;
  onGround: boolean;
  noTrack: boolean;
  emergency: boolean;
  military: boolean;
}

/** Build the GeoJSON FeatureCollection for the planes layer. */
export function buildPlaneFeatures(
  planes: Plane[],
  nowMs: number
): FeatureCollection<Point> {
  const features: Feature<Point, PlaneProps>[] = [];

  for (const p of planes) {
    let lat = p.lat;
    let lon = p.lon;

    // Dead reckoning: glide airborne planes forward between updates.
    const hasMotion = !p.onGround && p.track !== undefined && p.gsKt !== undefined;
    if (hasMotion && p.track !== undefined && p.gsKt !== undefined) {
      const ageOfFixSec = (nowMs - p.fetchedAt) / 1000 + p.seenPosSec;
      if (ageOfFixSec > 0 && ageOfFixSec <= MAX_EXTRAPOLATION_SEC) {
        [lat, lon] = deadReckon(p.lat, p.lon, p.track, p.gsKt, ageOfFixSec);
      }
    }

    features.push({
      type: "Feature",
      properties: {
        hex: p.hex,
        callsign: p.callsign,
        track: p.track ?? 0,
        altFt: p.altFt,
        onGround: p.onGround,
        // 'noTrack' means airborne without heading or speed (drawn north,
        // muted colour). Ground planes are styled grey via 'onGround'.
        noTrack: !p.onGround && (p.track === undefined || p.gsKt === undefined),
        emergency: p.emergency,
        military: p.military,
      },
      geometry: { type: "Point", coordinates: [lon, lat] },
    });
  }

  return { type: "FeatureCollection", features };
}
