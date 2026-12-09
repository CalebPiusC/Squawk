/**
 * Spec Section 5.7 CORS safety net: one tiny serverless proxy for the live
 * feeds. The app only uses it when the browser cannot reach the public APIs
 * directly (CORS, bot challenges, DNS/extension filtering) — direct browser
 * calls stay the default, so the app is still "no backend" in the normal case.
 *
 * GET /api/flights?p=0|1&lat=..&lon=..&radius=..          -> /v2/point/{lat}/{lon}/{radius}
 * GET /api/flights?p=0|1&kind=callsign|reg|hex&value=..   -> /v2/{kind}/{value}
 *
 * `p` indexes the provider allowlist below — nothing else can be requested,
 * so this can never be used as an open proxy.
 */
const PROVIDERS = ["https://api.airplanes.live/v2", "https://api.adsb.lol/v2"];

const KINDS = new Set(["callsign", "reg", "hex"]);
const VALUE_RE = /^[A-Za-z0-9-]{1,12}$/;
const UPSTREAM_TIMEOUT_MS = 8000;

function clampNumber(value: string | null, min: number, max: number): number | null {
  if (value === null) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.min(max, Math.max(min, n));
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const p = Number(url.searchParams.get("p"));
  const base = Number.isInteger(p) ? PROVIDERS[p] : undefined;
  if (!base) {
    return Response.json({ error: "unknown provider" }, { status: 400 });
  }

  let upstreamUrl: string;
  const kind = url.searchParams.get("kind");
  if (kind !== null) {
    const value = url.searchParams.get("value");
    if (!KINDS.has(kind) || value === null || !VALUE_RE.test(value)) {
      return Response.json({ error: "bad lookup" }, { status: 400 });
    }
    upstreamUrl = `${base}/${kind}/${encodeURIComponent(value)}`;
  } else {
    const lat = clampNumber(url.searchParams.get("lat"), -90, 90);
    const lon = clampNumber(url.searchParams.get("lon"), -180, 180);
    const radius = clampNumber(url.searchParams.get("radius"), 1, 250);
    if (lat === null || lon === null || radius === null) {
      return Response.json({ error: "bad point query" }, { status: 400 });
    }
    upstreamUrl = `${base}/point/${lat}/${lon}/${Math.round(radius)}`;
  }

  try {
    const upstream = await fetch(upstreamUrl, {
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      headers: { accept: "application/json" },
    });
    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store",
        "x-squawk-proxy": "1",
      },
    });
  } catch {
    return Response.json({ error: "upstream unreachable" }, { status: 502 });
  }
}
