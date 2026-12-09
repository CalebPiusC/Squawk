/** Geo math: haversine, bearings, great circles, dead reckoning (spec Sections 6.4, 6.5). */

const EARTH_R = 6371000; // metres
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function toRadians(deg: number): number {
  return deg * DEG2RAD;
}

export function toDegrees(rad: number): number {
  return rad * RAD2DEG;
}

/** Great-circle distance in metres between two points. */
export function haversineM(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);
  const dPhi = toRadians(lat2 - lat1);
  const dLambda = toRadians(lon2 - lon1);
  const a =
    Math.sin(dPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
  return 2 * EARTH_R * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Great-circle distance in nautical miles. */
export function haversineNm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  return haversineM(lat1, lon1, lat2, lon2) / 1852;
}

/** Initial bearing from point 1 to point 2, degrees 0-360. */
export function initialBearingDeg(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);
  const dLambda = toRadians(lon2 - lon1);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  return (toDegrees(Math.atan2(y, x)) + 360) % 360;
}

/**
 * Interpolate a great-circle path between two points with the standard
 * slerp formula. Returns [lat, lon] pairs (spec Section 6.5, 64 points).
 */
export function greatCirclePoints(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  segments = 64
): [number, number][] {
  const phi1 = toRadians(lat1);
  const lambda1 = toRadians(lon1);
  const phi2 = toRadians(lat2);
  const lambda2 = toRadians(lon2);

  const d =
    2 *
    Math.asin(
      Math.min(
        1,
        Math.sqrt(
          Math.sin((phi2 - phi1) / 2) ** 2 +
            Math.cos(phi1) * Math.cos(phi2) * Math.sin((lambda2 - lambda1) / 2) ** 2
        )
      )
    );
  if (d === 0) return [[lat1, lon1]];

  const points: [number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const f = i / segments;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(phi1) * Math.cos(lambda1) + B * Math.cos(phi2) * Math.cos(lambda2);
    const y = A * Math.cos(phi1) * Math.sin(lambda1) + B * Math.cos(phi2) * Math.sin(lambda2);
    const z = A * Math.sin(phi1) + B * Math.sin(phi2);
    points.push([
      toDegrees(Math.atan2(z, Math.sqrt(x * x + y * y))),
      toDegrees(Math.atan2(y, x)),
    ]);
  }
  return points;
}

/**
 * Move a plane forward from its last fix using speed and heading
 * (spec Section 6.4). Positions in degrees, speed in knots, dt in seconds.
 */
export function deadReckon(
  latDeg: number,
  lonDeg: number,
  trackDeg: number,
  gsKt: number,
  dtSec: number
): [number, number] {
  const lat1 = toRadians(latDeg);
  const lon1 = toRadians(lonDeg);
  const brg = toRadians(trackDeg);
  const d = gsKt * 0.514444 * dtSec; // metres travelled since the fix
  const dr = d / EARTH_R;
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(dr) + Math.cos(lat1) * Math.sin(dr) * Math.cos(brg)
  );
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(brg) * Math.sin(dr) * Math.cos(lat1),
      Math.cos(dr) - Math.sin(lat1) * Math.sin(lat2)
    );
  return [toDegrees(lat2), toDegrees(lon2)];
}

/** Fraction of the origin-destination great circle already flown, 0..1. */
export function routeProgress(
  originLat: number,
  originLon: number,
  destLat: number,
  destLon: number,
  planeLat: number,
  planeLon: number
): number {
  const total = haversineM(originLat, originLon, destLat, destLon);
  if (total === 0) return 0;
  const flown = haversineM(originLat, originLon, planeLat, planeLon);
  return Math.min(1, Math.max(0, flown / total));
}
