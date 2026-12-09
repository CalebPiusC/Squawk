/**
 * Detail lookups with fallbacks and caches (spec Sections 5.4, 5.5):
 * aircraft info and route via adsbdb -> hexdb.io, photos via
 * Planespotters.net -> adsbdb (airport-data.com) -> silhouette (in the UI).
 * A 404 is a normal "unknown" answer and is cached for 10 minutes.
 */
import { ADSBDB_BASE, HEXDB_BASE, PLANESPOTTERS_BASE } from "../config";
import type { AircraftInfo, Airport, PhotoInfo, RouteInfo } from "../types";
import { TtlCache, TTL } from "./cache";
import { fetchDetail } from "./flightApi";

const infoCache = new TtlCache<AircraftInfo | null>("squawk:info", 500);
const routeCache = new TtlCache<RouteInfo | null>("squawk:route", 200);
const photoCache = new TtlCache<PhotoInfo | null>("squawk:photo", 500);

/** Deduplicate concurrent lookups: two taps share one request (spec 5.6). */
const inflight = new Map<string, Promise<unknown>>();

function dedupe<T>(key: string, run: () => Promise<T>): Promise<T> {
  const existing = inflight.get(key);
  if (existing) return existing as Promise<T>;
  const p = run().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

// ---------- defensive field readers ----------

function asRecord(v: unknown): Record<string, unknown> | null {
  return v !== null && typeof v === "object" ? (v as Record<string, unknown>) : null;
}

function str(...candidates: unknown[]): string | undefined {
  for (const v of candidates) {
    if (typeof v === "string" && v.trim() !== "") return v.trim();
  }
  return undefined;
}

function num(...candidates: unknown[]): number | undefined {
  for (const v of candidates) {
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string" && v.trim() !== "") {
      const n = Number(v);
      if (Number.isFinite(n)) return n;
    }
  }
  return undefined;
}

// ---------- aircraft info (adsbdb -> hexdb) ----------

export function getAircraftInfo(hex: string): Promise<AircraftInfo | null> {
  const key = `info:${hex}`;
  const hit = infoCache.get(key);
  if (hit !== undefined) return Promise.resolve(hit);
  return dedupe(key, async () => {
    // Primary: adsbdb /v0/aircraft/{hex}
    try {
      const j = asRecord(await fetchDetail(`${ADSBDB_BASE}/aircraft/${hex}`));
      const resp = j ? asRecord(j["response"]) : null;
      const ac = resp ? asRecord(resp["aircraft"]) : null;
      if (ac) {
        const info: AircraftInfo = {
          hex,
          type: str(ac["type"]),
          icaoType: str(ac["icao_type"]),
          manufacturer: str(ac["manufacturer"]),
          registration: str(ac["registration"]),
          owner: str(ac["registered_owner"]),
          country: str(ac["registered_owner_country_name"]),
          photoUrl: str(ac["url_photo"], ac["url_photo_thumbnail"]),
        };
        infoCache.set(key, info, TTL.aircraftInfo);
        return info;
      }
    } catch {
      /* fall through */
    }
    // Fallback: hexdb.io aircraft lookup (field names vary; read defensively).
    try {
      const j = asRecord(await fetchDetail(`${HEXDB_BASE}/aircraft/${hex}`));
      if (j) {
        const info: AircraftInfo = {
          hex,
          type: str(j["type"], j["Type"], j["ICAOTypeCode"], j["icao_type_code"]),
          icaoType: str(j["ICAOTypeCode"], j["icao_type_code"]),
          manufacturer: str(j["manufacturer"], j["Manufacturer"]),
          registration: str(j["registration"], j["Registration"]),
          owner: str(j["Owner"], j["OwnerOperator"], j["Operator"], j["RegisteredOwner"], j["owner"]),
          country: str(j["Country"], j["country"]),
        };
        if (Object.values(info).some((v) => v !== undefined && v !== hex)) {
          infoCache.set(key, info, TTL.aircraftInfo);
          return info;
        }
      }
    } catch {
      /* unknown */
    }
    infoCache.set(key, null, TTL.miss);
    return null;
  });
}

// ---------- route (adsbdb -> hexdb) ----------

function airportFromAdsbdb(v: unknown): Airport | undefined {
  const o = asRecord(v);
  if (!o) return undefined;
  const lat = num(o["latitude"]);
  const lon = num(o["longitude"]);
  if (lat === undefined || lon === undefined) return undefined;
  return {
    name: str(o["name"]) ?? "",
    city: str(o["municipality"]),
    iata: str(o["iata_code"]),
    icao: str(o["icao_code"]),
    lat,
    lon,
    country: str(o["country_name"]),
  };
}

export function getRoute(callsign: string): Promise<RouteInfo | null> {
  const key = `route:${callsign}`;
  const hit = routeCache.get(key);
  if (hit !== undefined) return Promise.resolve(hit);
  return dedupe(key, async () => {
    // Primary: adsbdb /v0/callsign/{callsign}
    try {
      const j = asRecord(await fetchDetail(`${ADSBDB_BASE}/callsign/${encodeURIComponent(callsign)}`));
      const resp = j ? asRecord(j["response"]) : null;
      const fr = resp ? asRecord(resp["flightroute"]) : null;
      if (fr) {
        const airline = asRecord(fr["airline"]);
        const route: RouteInfo = {
          callsign,
          airline: str(airline?.["name"]),
          origin: airportFromAdsbdb(fr["origin"]),
          destination: airportFromAdsbdb(fr["destination"]),
        };
        if (route.origin || route.destination) {
          routeCache.set(key, route, TTL.route);
          return route;
        }
      }
    } catch {
      /* fall through */
    }
    // Fallback: hexdb.io route by callsign, then airport lookups for names.
    try {
      const j = asRecord(await fetchDetail(`${HEXDB_BASE}/route/callsign/${encodeURIComponent(callsign)}`));
      const routeStr = j ? str(j["route"], j["Route"], j["route_codes"]) : undefined;
      if (routeStr) {
        const codes = routeStr.split(/[-\s>]+/).filter((c) => c.length >= 3);
        if (codes.length >= 2) {
          const route: RouteInfo = {
            callsign,
            airline: str(j?.["airline_name"], j?.["airline"], j?.["operator"]),
            origin: await airportFromHexdb(codes[0]),
            destination: await airportFromHexdb(codes[1]),
          };
          if (route.origin || route.destination) {
            routeCache.set(key, route, TTL.route);
            return route;
          }
        }
      }
    } catch {
      /* unknown */
    }
    routeCache.set(key, null, TTL.miss);
    return null;
  });
}

async function airportFromHexdb(code: string): Promise<Airport | undefined> {
  try {
    const j = asRecord(await fetchDetail(`${HEXDB_BASE}/airport/${encodeURIComponent(code)}`));
    if (!j) return undefined;
    const lat = num(j["Latitude"], j["latitude"], j["Lat"]);
    const lon = num(j["Longitude"], j["longitude"], j["Lon"]);
    if (lat === undefined || lon === undefined) return undefined;
    return {
      name: str(j["Name"], j["name"], j["AirportName"]) ?? code,
      city: str(j["Municipality"], j["City"], j["city"]),
      iata: str(j["IATA"], j["iata"]) ?? (code.length === 3 ? code : undefined),
      icao: str(j["ICAO"], j["icao"]) ?? (code.length === 4 ? code : undefined),
      lat,
      lon,
      country: str(j["Country"], j["country"]),
    };
  } catch {
    return undefined;
  }
}

// ---------- photos (planespotters -> adsbdb) ----------

export function getPhoto(hex: string, reg?: string): Promise<PhotoInfo | null> {
  const key = `photo:${hex}:${reg ?? ""}`;
  const hit = photoCache.get(key);
  if (hit !== undefined) return Promise.resolve(hit);
  return dedupe(key, async () => {
    // 1: Planespotters.net public API (exact airframe when available).
    for (const path of [`/photos/hex/${encodeURIComponent(hex.toUpperCase())}`,
                        reg ? `/photos/reg/${encodeURIComponent(reg)}` : ""]) {
      if (path === "") continue;
      try {
        const j = asRecord(await fetchDetail(`${PLANESPOTTERS_BASE}${path}`));
        const photos = j ? (j["photos"] as unknown) : undefined;
        if (Array.isArray(photos) && photos.length > 0) {
          const p = asRecord(photos[0]);
          const thumbLarge = asRecord(p?.["thumbnail_large"]);
          const thumbSmall = asRecord(p?.["thumbnail_small"]);
          const url = str(thumbLarge?.["src"], thumbSmall?.["src"]);
          if (url) {
            const photographer = str(p?.["photographer"]) ?? "unknown photographer";
            const info: PhotoInfo = {
              url,
              credit: `Photo (c) ${photographer} / Planespotters.net`,
              link: str(p?.["link"]),
              source: "planespotters",
              generic:
                p?.["correct_aircraft"] === false ||
                p?.["generic"] === true ||
                p?.["is_generic"] === true,
            };
            photoCache.set(key, info, TTL.photo);
            return info;
          }
        }
      } catch {
        /* next source */
      }
    }
    // 2: adsbdb photo url (images come from airport-data.com).
    try {
      const j = asRecord(await fetchDetail(`${ADSBDB_BASE}/aircraft/${encodeURIComponent(hex)}`));
      const resp = j ? asRecord(j["response"]) : null;
      const ac = resp ? asRecord(resp["aircraft"]) : null;
      const url = ac ? str(ac["url_photo"], ac["url_photo_thumbnail"]) : undefined;
      if (url) {
        const info: PhotoInfo = {
          url,
          credit: "Photo via airport-data.com",
          source: "adsbdb",
          generic: true,
        };
        photoCache.set(key, info, TTL.photo);
        return info;
      }
    } catch {
      /* unknown */
    }
    // 3: hexdb image — only used if the docs show a stable endpoint; skipped.
    // 4: silhouette fallback lives in the UI (always available).
    photoCache.set(key, null, TTL.miss);
    return null;
  });
}
