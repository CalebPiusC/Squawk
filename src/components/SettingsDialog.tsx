import { useEffect, useState } from "react";
import {
  APP_NAME,
  APP_TAGLINE,
  APP_VERSION,
  GITHUB_URL,
} from "../config";
import { useAppStore } from "../store";
import { useInstallPrompt } from "../hooks/useInstallPrompt";
import type { Units } from "../types";
import NetworkDiagnostics from "./NetworkDiagnostics";

function ToggleRow({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="settings__row">
      <span>{label}</span>
      <button
        type="button"
        className={checked ? "fchip fchip--active" : "fchip"}
        aria-pressed={checked}
        aria-label={label}
        onClick={onToggle}
      >
        {checked ? "On" : "Off"}
      </button>
    </div>
  );
}

/** Settings dialog (spec Section 6.10): units, display toggles, about. */
export default function SettingsDialog() {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen);
  const { canInstall, ios, install } = useInstallPrompt();
  const [units, setUnits] = useState<Units>(settings.units);

  // Escape closes (accessibility).
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setSettingsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSettingsOpen]);

  const changeUnits = (u: Units): void => {
    setUnits(u);
    updateSettings({ units: u });
  };

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) setSettingsOpen(false);
      }}
    >
      <div className="settings">
        <div className="settings__head">
          <h2 className="settings__title">Settings</h2>
          <button
            type="button"
            className="btn btn--small btn--ghost"
            autoFocus
            onClick={() => setSettingsOpen(false)}
          >
            Close
          </button>
        </div>

        <p className="label">Units</p>
        <div className="segmented" role="group" aria-label="Units">
          <button
            type="button"
            className={units === "aviation" ? "fchip fchip--active" : "fchip"}
            aria-pressed={units === "aviation"}
            onClick={() => changeUnits("aviation")}
          >
            Aviation (ft, kt, nm)
          </button>
          <button
            type="button"
            className={units === "metric" ? "fchip fchip--active" : "fchip"}
            aria-pressed={units === "metric"}
            onClick={() => changeUnits("metric")}
          >
            Metric (m, km/h, km)
          </button>
        </div>

        <p className="label">Display</p>
        <ToggleRow
          label="Show plane trails"
          checked={settings.showTrails}
          onToggle={() => updateSettings({ showTrails: !settings.showTrails })}
        />
        <ToggleRow
          label="Show graticule"
          checked={settings.showGraticule}
          onToggle={() => updateSettings({ showGraticule: !settings.showGraticule })}
        />
        <ToggleRow
          label="Show planes on ground"
          checked={settings.showGround}
          onToggle={() => updateSettings({ showGround: !settings.showGround })}
        />

        {canInstall && (
          <>
            <p className="label">Install</p>
            <button
              type="button"
              className="btn btn--small"
              onClick={() => {
                if (ios) useAppStore.getState().pushToast("Use Share > Add to Home Screen");
                else void install();
              }}
            >
              Install app
            </button>
          </>
        )}

        <p className="label">Connection check</p>
        <NetworkDiagnostics />

        <p className="label">About</p>
        <div className="settings__about">
          <p>
            <strong>{APP_NAME}</strong> — {APP_TAGLINE}. Free and open source:
            the browser polls open ADS-B feeds for the area you are looking at.
          </p>
          <p>
            Live data: airplanes.live, adsb.lol (ODbL). Details: adsbdb,
            hexdb.io. Photos: Planespotters.net, airport-data.com. Map: © CARTO,
            © OpenStreetMap contributors.
          </p>
          <p className="settings__disclaimer">
            Not for navigation or safety use. Data may be incomplete or delayed.
          </p>
          <p>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              GitHub repository
            </a>{" "}
            · <span className="mono">v{APP_VERSION}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
