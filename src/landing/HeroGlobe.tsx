import { greatCirclePoints } from "../lib/geo";

/**
 * Wireframe globe illustration for the landing hero (reference UI):
 * orthographic projection, 15-degree graticule, lime markers and a
 * dashed great-circle arc. Pure SVG — no map engine on the landing page.
 */

const R = 260; // globe radius in SVG units
const SIZE = 640;
const ROT_LON = -15; // centre longitude
const ROT_LAT = 22; // centre latitude
const DEG2RAD = Math.PI / 180;

interface Projected {
  x: number;
  y: number;
  visible: boolean;
}

function project(lonDeg: number, latDeg: number): Projected {
  const lon = (lonDeg - ROT_LON) * DEG2RAD;
  const lat = latDeg * DEG2RAD;
  const lat0 = ROT_LAT * DEG2RAD;
  const cosc =
    Math.sin(lat0) * Math.sin(lat) + Math.cos(lat0) * Math.cos(lat) * Math.cos(lon);
  const x = R * Math.cos(lat) * Math.sin(lon);
  const y =
    R * (Math.cos(lat0) * Math.sin(lat) - Math.sin(lat0) * Math.cos(lat) * Math.cos(lon));
  return { x, y: -y, visible: cosc > 0 };
}

/** Build an SVG path string, breaking where the line passes behind the globe. */
function pathFrom(points: [number, number][], closeGaps = true): string {
  const parts: string[] = [];
  let open = false;
  for (const [lon, lat] of points) {
    const p = project(lon, lat);
    if (p.visible) {
      parts.push(`${open ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
      open = true;
    } else if (closeGaps) {
      open = false;
    }
  }
  return parts.join(" ");
}

function buildGraticulePaths(): string[] {
  const paths: string[] = [];
  // Parallels every 15 degrees.
  for (let lat = -75; lat <= 75; lat += 15) {
    const pts: [number, number][] = [];
    for (let lon = -180; lon <= 180; lon += 3) pts.push([lon, lat]);
    const d = pathFrom(pts);
    if (d) paths.push(d);
  }
  // Meridians every 15 degrees.
  for (let lon = -180; lon < 180; lon += 15) {
    const pts: [number, number][] = [];
    for (let lat = -90; lat <= 90; lat += 3) pts.push([lon, lat]);
    const d = pathFrom(pts);
    if (d) paths.push(d);
  }
  return paths;
}

function Marker({
  lon,
  lat,
  label,
  icon,
  delay = 0,
}: {
  lon: number;
  lat: number;
  label: string;
  icon: "plane" | "dot";
  delay?: number;
}) {
  const p = project(lon, lat);
  if (!p.visible) return null;
  return (
    <g transform={`translate(${p.x} ${p.y})`} className="hg-marker">
      <circle
        r="18"
        className="hg-marker__pulse"
        style={{ animationDelay: `${delay}s` }}
      />
      <circle r="18" className="hg-marker__ring" />
      <circle r="3.5" className="hg-marker__dot" />
      {icon === "plane" ? (
        <g transform="translate(-8.5 -8.5) scale(0.7)">
          <path
            fill="var(--accent)"
            d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"
          />
        </g>
      ) : null}
      <g transform="translate(26 -9)">
        <rect
          x="0"
          y="-13"
          width={label.length * 8.2 + 18}
          height="22"
          rx="11"
          className="hg-chip"
        />
        <text x="9" y="2" className="hg-chip__text">
          {label}
        </text>
      </g>
    </g>
  );
}

// Static geometry — deterministic, computed once at module load.
const GRATICULE_PATHS = buildGraticulePaths();
const ARC_PATH = pathFrom(greatCirclePoints(51.47, -0.45, 6.58, 3.32, 64)); // London -> Lagos

export default function HeroGlobe() {
  return (
    <svg
      className="hero-globe"
      viewBox={`${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}`}
      shapeRendering="geometricPrecision"
      role="img"
      aria-label="Wireframe globe with live flight markers"
    >
      <defs>
        <radialGradient id="hg-shade" cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#232821" />
          <stop offset="62%" stopColor="#141711" />
          <stop offset="100%" stopColor="#0B0D0A" />
        </radialGradient>
      </defs>

      {/* Sphere */}
      <circle r={R} fill="url(#hg-shade)" />
      <circle r={R} fill="none" stroke="rgba(232,235,228,0.18)" strokeWidth="1" />

      {/* Graticule — quiet enough to read as structure, not noise */}
      <g stroke="rgba(232,235,228,0.11)" strokeWidth="0.7" fill="none">
        {GRATICULE_PATHS.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>

      {/* Route arc */}
      <path
        d={ARC_PATH}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.6"
        strokeDasharray="5 7"
        opacity="0.85"
        className="hg-arc"
      />

      <Marker lon={-0.45} lat={51.47} label="BAW12 · FL350" icon="plane" />
      <Marker lon={3.32} lat={6.58} label="5N-BCT · 485 kt" icon="dot" delay={1.6} />
    </svg>
  );
}
