import { useAppStore } from "../store";

/** Always-visible, small, linked attribution (spec Section 16). */
export default function Footer() {
  return (
    <footer className="footer">
      <span>
        Live data:{" "}
        <a href="https://airplanes.live" target="_blank" rel="noreferrer">
          airplanes.live
        </a>
        ,{" "}
        <a href="https://adsb.lol" target="_blank" rel="noreferrer">
          adsb.lol
        </a>{" "}
        (ODbL). Details:{" "}
        <a href="https://www.adsbdb.com" target="_blank" rel="noreferrer">
          adsbdb
        </a>
        ,{" "}
        <a href="https://hexdb.io" target="_blank" rel="noreferrer">
          hexdb.io
        </a>
        . Photos:{" "}
        <a href="https://www.planespotters.net" target="_blank" rel="noreferrer">
          Planespotters.net
        </a>
        , airport-data.com.
      </span>
      <span>
        Map: ©{" "}
        <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">
          CARTO
        </a>
        , ©{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          OpenStreetMap
        </a>{" "}
        contributors. Not for navigation.
      </span>
    </footer>
  );
}

/** Non-blocking toasts at the bottom (spec Section 8). */
export function Toasts() {
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);
  if (toasts.length === 0) return null;
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <button
          key={t.id}
          type="button"
          className="toast"
          onClick={() => dismissToast(t.id)}
        >
          {t.text}
        </button>
      ))}
    </div>
  );
}
