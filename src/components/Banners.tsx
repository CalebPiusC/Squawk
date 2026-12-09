import { useAppStore } from "../store";
import { useOnline } from "../hooks/useOnline";

function IconWarning() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
      <path
        d="M12 3 22 20H2L12 3z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M12 10v4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="17" r="1.1" fill="currentColor" />
    </svg>
  );
}

/**
 * Status banners (spec Sections 6.8, 6.12): emergency strip when any visible
 * plane squawks 7500/7600/7700, offline strip when the browser is offline.
 * Both use text + icon, never colour alone. Tapping the emergency banner
 * selects the plane and flies to it.
 */
export default function Banners() {
  const planes = useAppStore((s) => s.planes);
  const map = useAppStore((s) => s.map);
  const online = useOnline();
  const demo = useAppStore((s) => s.demo);
  const feedError = useAppStore((s) => s.feedError);
  const emergencyPlanes = planes.filter((p) => p.emergency);
  const first = emergencyPlanes[0];

  return (
    <>
      {first && (
        <button
          type="button"
          className="banner banner--danger"
          onClick={() => {
            map?.easeTo({
              center: [first.lon, first.lat],
              zoom: Math.max(map.getZoom(), 6),
              duration: 1200,
            });
            useAppStore.getState().select(first.hex);
          }}
        >
          <IconWarning />
          <span>
            Emergency squawk {first.squawk ?? "????"}:{" "}
            {first.callsign !== "" ? first.callsign : (first.reg ?? first.hex)}
            {emergencyPlanes.length > 1 ? ` +${emergencyPlanes.length - 1} more` : ""}
          </span>
        </button>
      )}
      {!online && (
        <div className="banner banner--offline" role="status">
          <IconWarning />
          <span>Offline: live data unavailable</span>
        </div>
      )}
      {demo && (
        <div className="banner banner--demo" role="status">
          <IconWarning />
          <span>Demo: simulated aircraft (not live data)</span>
          <button
            type="button"
            className="banner__action"
            onClick={() => {
              useAppStore.getState().setDemo(false);
              useAppStore.getState().setFeedPlanes([]);
            }}
          >
            Exit demo
          </button>
        </div>
      )}
      {feedError && online && !demo && (
        <div className="banner banner--offline" role="status">
          <IconWarning />
          <span>Live feed unreachable — retrying</span>
          <button
            type="button"
            className="banner__action"
            onClick={() => useAppStore.getState().setDemo(true)}
          >
            Show demo traffic
          </button>
        </div>
      )}
    </>
  );
}
