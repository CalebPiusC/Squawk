import { useAppStore } from "../store";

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
 * Emergency banner (spec Section 6.8): red strip under the top bar when any
 * visible plane squawks 7500/7600/7700. Text + icon, never colour alone.
 * Tapping selects the plane and flies to it.
 */
export default function Banners() {
  const planes = useAppStore((s) => s.planes);
  const map = useAppStore((s) => s.map);
  const emergencyPlanes = planes.filter((p) => p.emergency);
  const first = emergencyPlanes[0];
  if (!first) return null;

  const who = first.callsign !== "" ? first.callsign : (first.reg ?? first.hex);
  const more =
    emergencyPlanes.length > 1 ? ` +${emergencyPlanes.length - 1} more` : "";

  return (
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
        Emergency squawk {first.squawk ?? "????"}: {who}
        {more}
      </span>
    </button>
  );
}
