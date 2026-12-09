import type { GeoJSONSource } from "maplibre-gl";
import { useAppStore } from "../store";

/** Inline SVG icons — no emoji in the UI (spec Section 19). */
function IconZoomIn() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M15.5 15.5 21 21M8 10.5h5M10.5 8v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconZoomOut() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M15.5 15.5 21 21M8 10.5h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconNearMe() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconGlobe() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <ellipse cx="12" cy="12" rx="4" ry="8.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3.8 9.2h16.4M3.8 14.8h16.4" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function IconFlat() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3.5 9.5h17M3.5 14.5h17M8 5.5v13M16 5.5v13" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function IconSettings() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Round map controls, bottom-right (spec Section 6.1). */
export default function Controls() {
  const map = useAppStore((s) => s.map);
  const projection = useAppStore((s) => s.projection);
  const setProjection = useAppStore((s) => s.setProjection);
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen);
  const pushToast = useAppStore((s) => s.pushToast);

  const flyToUser = (): void => {
    if (!map) return;
    if (!navigator.geolocation) {
      pushToast("Geolocation is not available in this browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { longitude, latitude } = pos.coords;
        useAppStore.getState().setUserLocation({ lat: latitude, lon: longitude });
        map.easeTo({ center: [longitude, latitude], zoom: 7, duration: 1500 });
        const source = map.getSource("user-location") as GeoJSONSource | null;
        if (source) {
          source.setData({
            type: "FeatureCollection",
            features: [
              {
                type: "Feature",
                properties: {},
                geometry: {
                  type: "Point",
                  coordinates: [longitude, latitude],
                },
              },
            ],
          });
        }
      },
      () => {
        pushToast("Location permission denied");
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  return (
    <div className="controls">
      <button
        type="button"
        className="ctrl-btn"
        aria-label="Zoom in"
        onClick={() => map?.zoomIn()}
      >
        <IconZoomIn />
      </button>
      <button
        type="button"
        className="ctrl-btn"
        aria-label="Zoom out"
        onClick={() => map?.zoomOut()}
      >
        <IconZoomOut />
      </button>
      <button
        type="button"
        className="ctrl-btn"
        aria-label="Near me"
        onClick={flyToUser}
      >
        <IconNearMe />
      </button>
      <button
        type="button"
        className="ctrl-btn"
        aria-label={projection === "globe" ? "Switch to flat map" : "Switch to globe"}
        onClick={() => setProjection(projection === "globe" ? "flat" : "globe")}
      >
        {projection === "globe" ? <IconGlobe /> : <IconFlat />}
      </button>
      <button
        type="button"
        className="ctrl-btn"
        aria-label="Settings"
        onClick={() => setSettingsOpen(true)}
      >
        <IconSettings />
      </button>
    </div>
  );
}
