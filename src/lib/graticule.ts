/** Graticule (lat/lon grid) generated in code as GeoJSON lines (spec Section 6.1). */
import type { Feature, FeatureCollection, LineString } from "geojson";

const STEP_DEG = 15; // grid every 15 degrees
const FINE_DEG = 2; // vertex every 2 degrees

/** Build latitude/longitude lines every 15 degrees as a GeoJSON FeatureCollection. */
export function buildGraticule(): FeatureCollection<LineString> {
  const features: Feature<LineString>[] = [];

  // Latitude lines (parallels), skip the poles.
  for (let lat = -75; lat <= 75; lat += STEP_DEG) {
    const coords: [number, number][] = [];
    for (let lon = -180; lon <= 180; lon += FINE_DEG) {
      coords.push([lon, lat]);
    }
    features.push({
      type: "Feature",
      properties: { kind: "parallel" },
      geometry: { type: "LineString", coordinates: coords },
    });
  }

  // Longitude lines (meridians).
  for (let lon = -180; lon < 180; lon += STEP_DEG) {
    const coords: [number, number][] = [];
    for (let lat = -85; lat <= 85; lat += FINE_DEG) {
      coords.push([lon, lat]);
    }
    features.push({
      type: "Feature",
      properties: { kind: "meridian" },
      geometry: { type: "LineString", coordinates: coords },
    });
  }

  return { type: "FeatureCollection", features };
}
