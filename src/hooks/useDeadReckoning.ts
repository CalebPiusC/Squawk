/**
 * 1 Hz dead-reckoned map updates (spec Sections 6.4, 12).
 * Planes live in the store but are read via getState — this hook is the only
 * thing pushing plane geometry to the map source, at most once per second.
 */
import { useEffect } from "react";
import type { GeoJSONSource } from "maplibre-gl";
import type { FeatureCollection } from "geojson";
import { planePassesFilter } from "../lib/filters";
import { buildPlaneFeatures } from "../lib/planeGeo";
import { useAppStore } from "../store";

const EMPTY: FeatureCollection = { type: "FeatureCollection", features: [] };

export function useDeadReckoning(): void {
  const map = useAppStore((s) => s.map);

  useEffect(() => {
    if (!map) return;
    let raf = 0;
    let lastTick = 0;

    const tick = (now: number): void => {
      raf = window.requestAnimationFrame(tick);
      if (now - lastTick < 1000) return;
      lastTick = now;
      const source = map.getSource("planes") as GeoJSONSource | null;
      if (!source) return;
      const { planes, filter, settings } = useAppStore.getState();
      // Filters remove planes from the source data (spec Section 6.8).
      const visible = planes.filter((p) =>
        planePassesFilter(p, filter, settings.showGround)
      );
      source.setData(
        visible.length === 0 ? EMPTY : buildPlaneFeatures(visible, Date.now())
      );

      // Pulse the red ring on emergency planes (spec Section 6.8).
      if (map.getLayer("emergency-ring")) {
        const radius = 12 + 5 * (1 + Math.sin(now / 300)) * 0.5;
        map.setPaintProperty("emergency-ring", "circle-radius", radius);
      }
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [map]);
}
