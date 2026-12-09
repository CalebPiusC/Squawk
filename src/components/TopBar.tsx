import { useEffect, useState } from "react";
import { APP_NAME } from "../config";
import { useAppStore } from "../store";
import SearchBar from "./SearchBar";

/** Logo mark: lime plane glyph. */
function LogoMark() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
      <path
        fill="var(--accent)"
        d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"
      />
    </svg>
  );
}

/** Top bar: logo, plane count, live dot with freshness (spec Sections 6.3, 8). */
export default function TopBar() {
  const planeCount = useAppStore((s) => s.planeCount);
  const lastUpdate = useAppStore((s) => s.lastUpdate);
  const [agoSec, setAgoSec] = useState(0);

  // Tick the freshness readout once a second (local state, not the planes).
  useEffect(() => {
    const id = window.setInterval(() => {
      setAgoSec(
        lastUpdate === null
          ? 0
          : Math.max(0, Math.round((Date.now() - lastUpdate) / 1000))
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [lastUpdate]);

  const live = lastUpdate !== null && agoSec < 30;

  return (
    <>
      {/* Thin progress line while the first data loads (spec Section 8). */}
      {lastUpdate === null && <div className="progress-line" role="presentation" />}
      <header className="topbar">
      <div className="topbar__logo">
        <LogoMark />
        <span className="topbar__wordmark">{APP_NAME}</span>
      </div>
      <SearchBar />
      <div className="topbar__status">
        <span className="topbar__count mono">{planeCount} planes in view</span>
        <span className="topbar__live">
          <span
            className={live ? "live-dot live-dot--on" : "live-dot"}
            aria-hidden="true"
          />
          <span className="label">
            {live ? `Live · ${agoSec}s` : lastUpdate === null ? "Tuning receivers..." : "Reconnecting"}
          </span>
        </span>
      </div>
    </header>
    </>
  );
}
