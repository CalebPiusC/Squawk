import { useEffect, useState } from "react";
import { CITIES } from "../config";
import { useAppStore } from "../store";

/**
 * City preset chips (spec Section 6.9): shown on first load, hidden after
 * the first interaction. Tapping flies there at zoom 7.
 */
export default function PresetChips() {
  const map = useAppStore((s) => s.map);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!map) return;
    const hide = (): void => setVisible(false);
    // Only real user gestures hide the row (flyTo/zoom animations do not).
    const onUserRotate = (e: { originalEvent?: unknown }): void => {
      if (e.originalEvent) hide();
    };
    map.on("dragstart", hide);
    map.on("zoom", onUserRotate);
    map.on("rotate", onUserRotate);
    return () => {
      map.off("dragstart", hide);
      map.off("zoom", onUserRotate);
      map.off("rotate", onUserRotate);
    };
  }, [map]);

  if (!visible) return null;

  return (
    <div className="presets" role="group" aria-label="City presets">
      {CITIES.map((c) => (
        <button
          key={c.name}
          type="button"
          className="fchip"
          onClick={() => {
            map?.flyTo({ center: [c.lon, c.lat], zoom: 7, duration: 1500 });
            setVisible(false);
          }}
        >
          {c.name}
        </button>
      ))}
    </div>
  );
}
