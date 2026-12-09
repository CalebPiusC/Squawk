// scripts/gen-icons.mjs — generates PWA icons + favicon from the lime plane mark.
// Run: node scripts/gen-icons.mjs   (any small script is allowed by the spec)
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const BG = "#0B0D0A";
const ACCENT = "#C8FF3D";

// Material Design 'flight' icon (Apache-2.0), pointing up.
const PLANE_PATH =
  "M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z";

/** Plane glyph on a transparent square. */
function glyphSvg(size, color) {
  const s = size / 24;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <g transform="scale(${s})"><path fill="${color}" d="${PLANE_PATH}"/></g>
  </svg>`;
}

/** App icon: rounded near-black square with the lime plane mark. */
function appIconSvg(size) {
  const r = size * 0.1875; // same ratio as the 512 master (rx 96)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" rx="${r}" fill="${BG}"/>
    <g transform="translate(${size / 2} ${size / 2}) scale(${(size / 512) * 11.2}) translate(-12 -12)">
      <path fill="${ACCENT}" d="${PLANE_PATH}"/>
    </g>
  </svg>`;
}

/** Maskable icon: full-bleed background, mark kept inside the 80% safe zone. */
function maskableSvg(size) {
  const scale = (size / 512) * 8.4; // mark ~52% of the canvas -> 24% padding
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="${BG}"/>
    <g transform="translate(${size / 2} ${size / 2}) scale(${scale}) translate(-12 -12)">
      <path fill="${ACCENT}" d="${PLANE_PATH}"/>
    </g>
  </svg>`;
}

async function png(svg, size, out) {
  const buf = await sharp(Buffer.from(svg)).resize(size, size).png().toBuffer();
  await writeFile(out, buf);
  console.log("wrote", out);
  return buf;
}

/** Minimal ICO container embedding a PNG payload (Vista+ format). */
function icoFromPng(pngBuf, size) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(1, 4); // one image
  const entry = Buffer.alloc(16);
  entry[0] = size >= 256 ? 0 : size;
  entry[1] = size >= 256 ? 0 : size;
  entry.writeUInt16LE(1, 4); // colour planes
  entry.writeUInt16LE(32, 6); // bits per pixel
  entry.writeUInt32LE(pngBuf.length, 8);
  entry.writeUInt32LE(22, 12); // payload offset
  return Buffer.concat([header, entry, pngBuf]);
}

await mkdir("public", { recursive: true });

await png(appIconSvg(512), 192, "public/pwa-192x192.png");
await png(appIconSvg(512), 512, "public/pwa-512x512.png");
await png(maskableSvg(512), 512, "public/maskable-512x512.png");
await png(maskableSvg(512), 180, "public/apple-touch-icon-180x180.png");
const faviconPng = await png(appIconSvg(512), 64, "public/favicon-64.png");
await writeFile("public/favicon.ico", icoFromPng(faviconPng, 64));
console.log("wrote public/favicon.ico");

// The raw 64px PNG is only an intermediate for the .ico.
await (await import("node:fs/promises")).rm("public/favicon-64.png");
