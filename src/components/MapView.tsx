import { useEffect, useRef, useState } from "react";
import { Map as MLMap } from "maplibre-gl";
import type {
  DataDrivenPropertyValueSpecification,
  SymbolLayerSpecification,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  DEFAULT_CENTER,
  DEFAULT_ZOOM,
  INTRO_ZOOM,
  MAP_STYLE_URL,
} from "../config";
import { buildGraticule } from "../lib/graticule";
import { makePlaneImage } from "../lib/planeIcon";
import { useAppStore } from "../store";

/** Subtle lime-tinted dark sky glow for globe mode (optional, guarded). */
const SKY = {
  "sky-color": "#0B0D0A",
  "horizon-color": "#1A2114",
  "fog-color": "#0B0D0A",
  "horizon-fog-blend": 0.85,
  "sky-horizon-blend": 0.7,
  "star-intensity": 0.08,
};

const GRATICULE_ID = "graticule";
const USER_SOURCE_ID = "user-location";

/** Detect WebGL before creating the map (spec Section 11). */
function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

/** Map creation, style, graticule layer, intro animation. Clicks arrive in later phases. */
export default function MapView() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MLMap | null>(null);
  const [styleError, setStyleError] = useState(false);
  const [webgl] = useState(() => !hasWebGL());
  const mapFailed = useAppStore((s) => s.mapFailed);
  const setMap = useAppStore((s) => s.setMap);
  const projection = useAppStore((s) => s.projection);
  const showGraticule = useAppStore((s) => s.settings.showGraticule);

  // Create the map once.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const initial = useAppStore.getState().projection;
    // Some browsers/environments throw from the constructor when WebGL is
    // unavailable (e.g. locked-down iframes) — show the message, never blank.
    let map: MLMap;
    try {
      map = new MLMap({
        container,
        style: MAP_STYLE_URL,
        center: [DEFAULT_CENTER[0], DEFAULT_CENTER[1]],
        zoom: DEFAULT_ZOOM,
        attributionControl: false,
      });
    } catch {
      useAppStore.getState().setMapFailed(true);
      return;
    }
    mapRef.current = map;
    setMap(map);

    map.on("style.load", () => {
      // Globe projection (MapLibre 5+). Falls back to flat on older builds.
      try {
        map.setProjection({ type: initial === "globe" ? "globe" : "mercator" });
      } catch {
        /* projection API unavailable: stay on default */
      }
      const skyMap = map as MLMap & {
        setSky?: (sky: typeof SKY) => void;
      };
      try {
        skyMap.setSky?.(SKY);
      } catch {
        /* sky API unavailable: skip */
      }
    });

    map.on("load", () => {
      // Wireframe graticule in dim lime (spec Section 6.1).
      map.addSource("graticule", { type: "geojson", data: buildGraticule() });
      map.addLayer({
        id: GRATICULE_ID,
        type: "line",
        source: "graticule",
        paint: {
          "line-color": "#C8FF3D",
          "line-opacity": 0.12,
          "line-width": 0.6,
        },
      });
      if (!useAppStore.getState().settings.showGraticule) {
        map.setLayoutProperty(GRATICULE_ID, "visibility", "none");
      }

      // Small lime dot for the user position (used by "Near me").
      map.addSource(USER_SOURCE_ID, {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: USER_SOURCE_ID,
        type: "circle",
        source: USER_SOURCE_ID,
        paint: {
          "circle-radius": 5,
          "circle-color": "#C8FF3D",
          "circle-stroke-color": "#0B0D0A",
          "circle-stroke-width": 2,
        },
      });

      // Selection ring, trail and route layers (spec Section 6.5).
      map.addSource("trail", {
        type: "geojson",
        lineMetrics: true,
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "trail",
        type: "line",
        source: "trail",
        layout: { visibility: "none", "line-cap": "round", "line-join": "round" },
        paint: {
          "line-width": 2.5,
          // Fading trail: transparent at the oldest point, lime at the newest.
          "line-gradient": [
            "interpolate",
            ["linear"],
            ["line-progress"],
            0,
            "rgba(200,255,61,0)",
            1,
            "rgba(200,255,61,0.8)",
          ],
        },
      });
      map.addSource("route-line", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route-line",
        paint: {
          "line-color": "#C8FF3D",
          "line-opacity": 0.35,
          "line-width": 1.5,
          "line-dasharray": [2, 2.5],
        },
      });
      map.addSource("route-dots", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "route-dots",
        type: "circle",
        source: "route-dots",
        paint: {
          "circle-radius": 3.5,
          "circle-color": "#C8FF3D",
          "circle-opacity": 0.8,
        },
      });

      // Aircraft layer: SDF plane icon, coloured by altitude (spec Section 6.2).
      map.addImage("plane", makePlaneImage(64), { sdf: true });
      map.addSource("planes", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      const commonLayout: SymbolLayerSpecification["layout"] = {
        "icon-image": "plane",
        "icon-rotate": ["get", "track"],
        "icon-rotation-alignment": "map",
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
      };
      const colorPaint: SymbolLayerSpecification["paint"] = {
        // Emergency red, then muted when no heading, grey on ground,
        // else the altitude ramp (spec Section 8).
        "icon-color": [
          "case",
          ["get", "emergency"],
          "#FF4D4D",
          ["get", "noTrack"],
          "#8A9082",
          ["get", "onGround"],
          "#7B8274",
          [
            "interpolate",
            ["linear"],
            ["coalesce", ["get", "altFt"], 0],
            0,
            "#7B8274",
            1000,
            "#FF9F43",
            10000,
            "#FFE14D",
            20000,
            "#C8FF3D",
            30000,
            "#3DFFB0",
            40000,
            "#3DC8FF",
            45000,
            "#A78BFA",
          ],
        ],
      };
      // Zoom-interpolated icon sizes (camera expressions need a cast with
      // MapLibre's TS bindings: icon-size is typed as data-driven only).
      const groundSize = [
        "interpolate",
        ["zoom"],
        3,
        0.2,
        8,
        0.36,
        12,
        0.58,
      ] as unknown as DataDrivenPropertyValueSpecification<number>;
      const airSize = [
        "interpolate",
        ["zoom"],
        3,
        0.3,
        8,
        0.55,
        12,
        0.9,
      ] as unknown as DataDrivenPropertyValueSpecification<number>;
      // Ground planes are grey and drawn smaller.
      map.addLayer({
        id: "planes-ground",
        type: "symbol",
        source: "planes",
        filter: ["==", ["get", "onGround"], true],
        layout: {
          ...commonLayout,
          "icon-size": groundSize,
        },
        paint: colorPaint,
      });
      map.addLayer({
        id: "planes",
        type: "symbol",
        source: "planes",
        filter: ["!=", ["get", "onGround"], true],
        layout: {
          ...commonLayout,
          "icon-size": airSize,
        },
        paint: colorPaint,
      });
      // Lime selection ring on the tapped plane.
      map.addLayer({
        id: "selection-ring",
        type: "circle",
        source: "planes",
        filter: ["==", ["get", "hex"], ""],
        paint: {
          "circle-radius": 17,
          "circle-color": "rgba(200,255,61,0.08)",
          "circle-stroke-color": "#C8FF3D",
          "circle-stroke-width": 2,
        },
      });
      // Pulsing red ring on emergency planes (radius animated at 1 Hz).
      map.addLayer({
        id: "emergency-ring",
        type: "circle",
        source: "planes",
        filter: ["get", "emergency"],
        paint: {
          "circle-radius": 14,
          "circle-color": "rgba(255,77,77,0.12)",
          "circle-stroke-color": "#FF4D4D",
          "circle-stroke-width": 2,
        },
      });

      // Intro animation, once per session (spec Section 6.1).
      let introDone = true;
      try {
        introDone = sessionStorage.getItem("squawk:intro") === "1";
      } catch {
        /* private mode: skip the intro */
      }
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!introDone && !reduced) {
        map.jumpTo({
          center: [DEFAULT_CENTER[0], DEFAULT_CENTER[1]],
          zoom: INTRO_ZOOM,
          bearing: -38,
        });
        map.easeTo({
          center: [DEFAULT_CENTER[0], DEFAULT_CENTER[1]],
          zoom: DEFAULT_ZOOM,
          bearing: 0,
          duration: 3200,
        });
        try {
          sessionStorage.setItem("squawk:intro", "1");
        } catch {
          /* private mode */
        }
      } else {
        map.jumpTo({
          center: [DEFAULT_CENTER[0], DEFAULT_CENTER[1]],
          zoom: DEFAULT_ZOOM,
          bearing: 0,
        });
      }
    });

    map.on("error", (e) => {
      const message = e?.error?.message ?? "";
      if (/style|fetch|ajax|load/i.test(message)) {
        setStyleError(true);
      }
    });

    return () => {
      setMap(null);
      map.remove();
      mapRef.current = null;
    };
    // Map is created once; later changes are applied by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply globe/flat toggle.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    try {
      map.setProjection({ type: projection === "globe" ? "globe" : "mercator" });
    } catch {
      /* projection API unavailable */
    }
  }, [projection]);

  // Apply graticule visibility.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getLayer(GRATICULE_ID)) return;
    map.setLayoutProperty(
      GRATICULE_ID,
      "visibility",
      showGraticule ? "visible" : "none"
    );
  }, [showGraticule]);

  if (webgl || mapFailed) {
    return (
      <div className="map map--message" role="alert">
        Your browser does not support WebGL, which this map needs.
      </div>
    );
  }

  return (
    <div className="map">
      <div ref={containerRef} className="map__canvas" />
      {styleError && (
        <div className="map map--message" role="alert">
          <p>Map style failed to load.</p>
          <button
            type="button"
            className="btn"
            onClick={() => window.location.reload()}
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
}
