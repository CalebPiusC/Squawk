/**
 * Polling loop for live positions (spec Sections 5.6, 6.3):
 * 10s interval, pause when hidden, resume with an immediate fetch,
 * viewport-based request rules, 250 nm cap, de-duplication, backoff on errors.
 */
import { useEffect } from "react";
import type { LngLat, Map as MLMap } from "maplibre-gl";
import {
  BACKOFF_STEPS_MS,
  MAX_PLANES,
  MAX_RADIUS_NM,
  POLL_INTERVAL_MS,
  STAGGER_MS,
  ZOOM_FETCH_MIN,
  ZOOM_FETCH_SINGLE,
} from "../config";
import { fetchLiveArea } from "../lib/flightApi";
import { demoTick } from "../lib/demo";
import { haversineNm } from "../lib/geo";
import type { Plane } from "../types";
import { useAppStore } from "../store";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/** One fetch round for the current viewport (spec Section 6.3). */
async function fetchForViewport(map: MLMap): Promise<void> {
  const zoom = map.getZoom();
  const bounds = map.getBounds();
  const center = map.getCenter();
  const collected: Plane[] = [];
  const seen = new Set<string>();
  const add = (planes: Plane[]): void => {
    for (const p of planes) {
      if (!seen.has(p.hex)) {
        seen.add(p.hex);
        collected.push(p);
      }
    }
  };

  if (zoom >= ZOOM_FETCH_SINGLE) {
    // One request at the centre; radius = centre-to-corner, capped at 250 nm.
    const ne = bounds.getNorthEast();
    const cornerNm = haversineNm(center.lat, center.lng, ne.lat, ne.lng);
    const { planes } = await fetchLiveArea(
      center.lat,
      center.lng,
      Math.min(MAX_RADIUS_NM, Math.max(1, Math.ceil(cornerNm)))
    );
    add(planes);
  } else {
    // Zoom 4-6: centre + four half-way points toward the corners, staggered.
    // Coverage is best-effort: keep partial results, only fail if all fail.
    const ne = bounds.getNorthEast();
    const sw = bounds.getSouthWest();
    const mid = (a: number, b: number): number => a + (b - a) * 0.5;
    const points: Array<[number, number]> = [
      [center.lat, center.lng],
      [mid(center.lat, ne.lat), mid(center.lng, ne.lng)],
      [mid(center.lat, ne.lat), mid(center.lng, sw.lng)],
      [mid(center.lat, sw.lat), mid(center.lng, ne.lng)],
      [mid(center.lat, sw.lat), mid(center.lng, sw.lng)],
    ];
    let failures = 0;
    for (const [la, lo] of points) {
      try {
        const { planes } = await fetchLiveArea(la, lo, MAX_RADIUS_NM);
        add(planes);
      } catch {
        failures += 1;
      }
      await sleep(STAGGER_MS);
    }
    if (failures === points.length) {
      throw new Error("all point requests failed");
    }
  }

  ingest(collected, center);
}

/** Cap at MAX_PLANES: keep nearest to centre + selected/emergency/military. */
function ingest(planes: Plane[], center: LngLat): void {
  let list = planes;
  if (planes.length > MAX_PLANES) {
    const state = useAppStore.getState();
    const keep = new Set<string>();
    if (state.selectedHex) keep.add(state.selectedHex);
    for (const p of planes) {
      if (p.emergency || p.military) keep.add(p.hex);
    }
    const scored = planes
      .map((p) => ({ p, d: haversineNm(center.lat, center.lng, p.lat, p.lon) }))
      .sort((a, b) => a.d - b.d);
    list = scored
      .filter((s, i) => i < MAX_PLANES || keep.has(s.p.hex))
      .map((s) => s.p);
  }
  useAppStore.getState().setFeedPlanes(list);
}

export function useFlightPolling(): void {
  const map = useAppStore((s) => s.map);

  useEffect(() => {
    if (!map) return;
    // Demo traffic via ?demo=1 (also available from the error banners).
    if (new URLSearchParams(window.location.search).has("demo")) {
      useAppStore.getState().setDemo(true);
    }
    let stopped = false;
    let inFlight = false;
    let timer = 0;
    let moveTimer = 0;
    let backoffIdx = -1; // -1 = healthy, otherwise index into BACKOFF_STEPS_MS
    let errorToastShown = false;

    const scheduleNext = (delay: number): void => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void runRound(), delay);
    };

    const runRound = async (): Promise<void> => {
      if (stopped || inFlight || document.hidden) return;
      const store = useAppStore.getState();
      if (store.demo) {
        // Simulated traffic keeps the whole pipeline exercised (clearly labelled).
        store.setFeedPlanes(demoTick(map));
        store.setFeedError(false);
        store.setHint(null);
        scheduleNext(POLL_INTERVAL_MS);
        return;
      }
      if (map.getZoom() < ZOOM_FETCH_MIN) {
        // Keep the last data on screen, just hint (spec Section 6.3).
        store.setHint("Zoom in to load live planes");
        scheduleNext(POLL_INTERVAL_MS);
        return;
      }
      store.setHint(null);
      inFlight = true;
      try {
        await fetchForViewport(map);
        backoffIdx = -1;
        errorToastShown = false;
      } catch {
        // Back off 10s, 20s, 40s ... up to 120s (spec Section 5.6).
        backoffIdx = Math.min(backoffIdx + 1, BACKOFF_STEPS_MS.length - 1);
        useAppStore.getState().setFeedError(true);
        if (!errorToastShown) {
          errorToastShown = true;
          useAppStore.getState().pushToast("Live feed unavailable, retrying...");
        }
      } finally {
        inFlight = false;
        scheduleNext(backoffIdx === -1 ? POLL_INTERVAL_MS : BACKOFF_STEPS_MS[backoffIdx]);
      }
    };

    // Pause while hidden; resume with an immediate fetch.
    const onVisibility = (): void => {
      if (document.hidden) {
        window.clearTimeout(timer);
      } else {
        void runRound();
      }
    };

    // Re-run the fetch rule shortly after the view moves (debounced 600 ms).
    const onMoveEnd = (): void => {
      window.clearTimeout(moveTimer);
      moveTimer = window.setTimeout(() => void runRound(), 600);
    };

    document.addEventListener("visibilitychange", onVisibility);
    map.on("moveend", onMoveEnd);
    void runRound();

    return () => {
      stopped = true;
      window.clearTimeout(timer);
      window.clearTimeout(moveTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      map.off("moveend", onMoveEnd);
    };
  }, [map]);
}
