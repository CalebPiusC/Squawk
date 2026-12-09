/**
 * Plane icon drawn on a canvas and registered as an SDF image so it can be
 * recoloured per plane (spec Section 6.2). Material Design 'flight' icon,
 * 24x24 viewBox, points up (north). Apache-2.0.
 */

export const PLANE_PATH =
  "M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22" +
  "l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z";

/** Draw the white plane glyph onto a square canvas as ImageData (for SDF). */
export function makePlaneImage(size = 64): ImageData {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d canvas unavailable");
  g.scale(size / 24, size / 24);
  g.fillStyle = "#fff";
  g.fill(new Path2D(PLANE_PATH));
  return g.getImageData(0, 0, size, size);
}

/**
 * Altitude colour ramp (spec Section 8): feet -> colour.
 * On ground is grey; the rest interpolates orange -> yellow -> lime -> mint -> cyan -> violet.
 */
export const ALT_RAMP: Array<[number, string]> = [
  [0, "#7B8274"], // ground / sea level
  [1000, "#FF9F43"],
  [10000, "#FFE14D"],
  [20000, "#C8FF3D"],
  [30000, "#3DFFB0"],
  [40000, "#3DC8FF"],
  [45000, "#A78BFA"],
];

/** Interpolate the altitude ramp for legend/labels (linear in feet). */
export function altitudeColor(altFt: number | null, onGround: boolean): string {
  if (onGround || altFt === null) return ALT_RAMP[0][1];
  if (altFt <= ALT_RAMP[0][0]) return ALT_RAMP[0][1];
  for (let i = 1; i < ALT_RAMP.length; i++) {
    const [stop, color] = ALT_RAMP[i];
    const [prevStop, prevColor] = ALT_RAMP[i - 1];
    if (altFt <= stop) {
      const t = (altFt - prevStop) / (stop - prevStop);
      return mixHex(prevColor, color, t);
    }
  }
  return ALT_RAMP[ALT_RAMP.length - 1][1];
}

function mixHex(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round((pa >> 16) + (((pb >> 16) - (pa >> 16)) * t));
  const g = Math.round(((pa >> 8) & 0xff) + ((((pb >> 8) & 0xff) - ((pa >> 8) & 0xff)) * t));
  const bl = Math.round((pa & 0xff) + (((pb & 0xff) - (pa & 0xff)) * t));
  return `#${((r << 16) | (g << 8) | bl).toString(16).padStart(6, "0")}`;
}
