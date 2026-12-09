/**
 * Selection behaviour (spec Sections 6.5, 6.11): click/Escape handling,
 * ?hex= URL sync + deep link, trail recording, signal-lost watchdog,
 * follow mode, and keeping the selection/route/trail layers in sync.
 */
import { useEffect, useState } from "react";
import type { Feature, FeatureCollection, LineString, Point } from "geojson";
import type { GeoJSONSource, MapMouseEvent } from "maplibre-gl";
import { HEX_PARAM } from "../config";
import { lookupHex } from "../lib/flightApi";
import { greatCirclePoints } from "../lib/geo";
import { useAppStore } from "../store";

const EMPTY_FC: FeatureCollection = { type: "FeatureCollection", features: [] };
const SIGNAL_LOST_MS = 60_000;

function setLineData(
  source: GeoJSONSource | null,
  coords: Array<[number, number]> // [lon, lat]
): void {
  if (!source) return;
  if (coords.length < 2) {
    source.setData(EMPTY_FC);
    return;
  }
  const feature: Feature<LineString> = {
    type: "Feature",
    properties: {},
    geometry: { type: "LineString", coordinates: coords },
  };
  source.setData(feature);
}

export function useSelection(): void {
  const map = useAppStore((s) => s.map);
  const selectedHex = useAppStore((s) => s.selectedHex);
  const selectedRoute = useAppStore((s) => s.selectedRoute);
  const trail = useAppStore((s) => s.trail);
  const followMode = useAppStore((s) => s.followMode);
  const showTrails = useAppStore((s) => s.settings.showTrails);
  const lastUpdate = useAppStore((s) => s.lastUpdate);

  // Plane taps (generous 14px hit box) select; empty space deselects (6.5).
  useEffect(() => {
    if (!map) return;
    const onClick = (e: MapMouseEvent): void => {
      if (!map.getLayer("planes")) return;
      const { x, y } = e.point;
      const features = map.queryRenderedFeatures(
        [
          [x - 7, y - 7],
          [x + 7, y + 7],
        ],
        { layers: ["planes", "planes-ground"] }
      );
      let best: string | null = null;
      let bestDist = Infinity;
      for (const f of features) {
        const hex = f.properties?.hex;
        if (typeof hex !== "string" || f.geometry.type !== "Point") continue;
        const [lon, lat] = f.geometry.coordinates as [number, number];
        const p = map.project([lon, lat]);
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestDist) {
          bestDist = d;
          best = hex;
        }
      }
      useAppStore.getState().select(best);
    };
    map.on("click", onClick);

    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") useAppStore.getState().select(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      map.off("click", onClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [map]);

  // Keep the URL shareable: ?hex= reflects the selection (6.11).
  useEffect(() => {
    const url = new URL(window.location.href);
    if (selectedHex) url.searchParams.set(HEX_PARAM, selectedHex);
    else url.searchParams.delete(HEX_PARAM);
    try {
      window.history.replaceState(window.history.state, "", url);
    } catch {
      // Sandboxed preview iframes can forbid history writes — the app
      // keeps working, only the shareable URL sync is skipped.
    }
  }, [selectedHex]);

  // Deep link on load: ?hex= -> match the live feed first (works offline and
  // in demo mode), then fall back to a remote lookup. Silently ignore misses.
  // The parameter is captured on the first render, before the URL-sync effect
  // above rewrites the address bar.
  const [deepLinkHex] = useState(
    () => new URL(window.location.href).searchParams.get(HEX_PARAM)
  );
  const planes = useAppStore((s) => s.planes);
  useEffect(() => {
    if (!map || !deepLinkHex || useAppStore.getState().selectedHex) return;
    const local = planes.find((p) => p.hex === deepLinkHex);
    if (local) {
      map.flyTo({ center: [local.lon, local.lat], zoom: 7, duration: 1800 });
      useAppStore.getState().select(local.hex);
    }
  }, [map, planes, deepLinkHex]);

  useEffect(() => {
    if (!map || !deepLinkHex || useAppStore.getState().selectedHex) return;
    if (useAppStore.getState().planes.some((p) => p.hex === deepLinkHex)) return;
    let cancelled = false;
    void lookupHex(deepLinkHex)
      .then((planes) => {
        if (cancelled || planes.length === 0) return;
        const p = planes.find((x) => !x.onGround) ?? planes[0];
        useAppStore.getState().mergePlanes([p]);
        map.flyTo({ center: [p.lon, p.lat], zoom: 7, duration: 1800 });
        useAppStore.getState().select(p.hex);
      })
      .catch(() => {
        /* ignore silently */
      });
    return () => {
      cancelled = true;
    };
  }, [map, deepLinkHex]);

  // Record the selected plane's real fixes for the fading trail (6.5).
  useEffect(() => {
    if (!selectedHex || lastUpdate === null) return;
    const plane = useAppStore.getState().planes.find((p) => p.hex === selectedHex);
    if (plane) useAppStore.getState().recordTrailPoint(plane.lat, plane.lon);
  }, [selectedHex, lastUpdate]);

  // Signal-lost watchdog: tag for 60s, then deselect with a toast (Section 11).
  useEffect(() => {
    if (!selectedHex) return;
    let missingSince: number | null = null;
    const id = window.setInterval(() => {
      const st = useAppStore.getState();
      const found = st.planes.some((p) => p.hex === selectedHex);
      if (found) {
        missingSince = null;
        return;
      }
      if (missingSince === null) {
        missingSince = Date.now();
      } else if (Date.now() - missingSince > SIGNAL_LOST_MS) {
        missingSince = null;
        st.select(null);
        st.pushToast("Signal lost — aircraft left receiver coverage");
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [selectedHex]);

  // Follow mode: keep the camera on the plane; any manual drag stops it (6.5).
  useEffect(() => {
    if (!map) return;
    const stop = (): void => {
      if (useAppStore.getState().followMode) {
        useAppStore.getState().setFollowMode(false);
      }
    };
    map.on("dragstart", stop);
    return () => {
      map.off("dragstart", stop);
    };
  }, [map]);

  useEffect(() => {
    if (!map || !followMode || !selectedHex) return;
    const id = window.setInterval(() => {
      const st = useAppStore.getState();
      const plane = st.planes.find((p) => p.hex === selectedHex);
      if (!plane) return;
      map.easeTo({ center: [plane.lon, plane.lat], duration: 950, essential: true });
    }, 1000);
    return () => window.clearInterval(id);
  }, [map, followMode, selectedHex]);

  // Selection ring filter follows the selection.
  useEffect(() => {
    if (!map || !map.getLayer("selection-ring")) return;
    map.setFilter("selection-ring", ["==", ["get", "hex"], selectedHex ?? ""]);
  }, [map, selectedHex]);

  // Trail layer data + visibility.
  useEffect(() => {
    if (!map || !map.getLayer("trail")) return;
    map.setLayoutProperty(
      "trail",
      "visibility",
      showTrails && selectedHex !== null ? "visible" : "none"
    );
    const source = map.getSource("trail") as GeoJSONSource | null;
    setLineData(
      source,
      trail.map(([lat, lon]) => [lon, lat])
    );
  }, [map, trail, selectedHex, showTrails]);

  // Route line + airport dots from the looked-up route (6.5).
  useEffect(() => {
    if (!map) return;
    const lineSource = map.getSource("route-line") as GeoJSONSource | null;
    const dotSource = map.getSource("route-dots") as GeoJSONSource | null;
    if (!lineSource || !dotSource) return;
    const origin = selectedRoute?.origin;
    const destination = selectedRoute?.destination;
    if (origin && destination) {
      const pts = greatCirclePoints(origin.lat, origin.lon, destination.lat, destination.lon, 64);
      setLineData(
        lineSource,
        pts.map(([lat, lon]) => [lon, lat])
      );
      const dot = (lon: number, lat: number): Feature<Point> => ({
        type: "Feature",
        properties: {},
        geometry: { type: "Point", coordinates: [lon, lat] },
      });
      dotSource.setData({
        type: "FeatureCollection",
        features: [dot(origin.lon, origin.lat), dot(destination.lon, destination.lat)],
      });
    } else {
      lineSource.setData(EMPTY_FC);
      dotSource.setData(EMPTY_FC);
    }
  }, [map, selectedRoute]);
}
