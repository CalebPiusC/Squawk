/** Shared data model (spec Section 7). */

export type Units = "aviation" | "metric";

export interface Plane {
  hex: string; // lowercase ICAO24
  callsign: string; // trimmed, may be ""
  reg?: string;
  type?: string; // ICAO type code e.g. "B738"
  category?: string; // "A3", "A7", ...
  lat: number;
  lon: number;
  onGround: boolean;
  altFt: number | null; // null when unknown or on ground
  gsKt?: number;
  track?: number; // degrees 0-360
  vsFpm?: number;
  squawk?: string;
  military: boolean; // (dbFlags & 1) === 1
  emergency: boolean; // squawk is 7500, 7600 or 7700
  seenPosSec: number;
  fetchedAt: number; // Date.now() when received
}

export interface AircraftInfo {
  hex: string;
  type?: string;
  icaoType?: string;
  manufacturer?: string;
  registration?: string;
  owner?: string;
  country?: string;
  photoUrl?: string;
}

export interface Airport {
  name: string;
  city?: string;
  iata?: string;
  icao?: string;
  lat: number;
  lon: number;
  country?: string;
}

export interface RouteInfo {
  callsign: string;
  airline?: string;
  origin?: Airport;
  destination?: Airport;
}

export interface PhotoInfo {
  url: string;
  credit: string;
  link?: string;
  source: "planespotters" | "adsbdb" | "hexdb" | "silhouette";
  /** True when the photo may show a similar aircraft, not this exact airframe. */
  generic?: boolean;
}

export type ProviderId = "airplaneslive" | "adsblol";
