import { useEffect, useRef, useState } from "react";
import { Map as MLMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  DEFAULT_CENTER,
  DEFAULT_ZOOM,
  INTRO_ZOOM,
  MAP_STYLE_URL,
} from "../config";
import { buildGraticule } from "../lib/graticule";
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
  const setMap = useAppStore((s) => s.setMap);
  const projection = useAppStore((s) => s.projection);
  const showGraticule = useAppStore((s) => s.settings.showGraticule);

  // Create the map once.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const initial = useAppStore.getState().projection;
    const map = new MLMap({
      container,
      style: MAP_STYLE_URL,
      center: [DEFAULT_CENTER[0], DEFAULT_CENTER[1]],
      zoom: DEFAULT_ZOOM,
      attributionControl: false,
    });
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

  if (webgl) {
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
