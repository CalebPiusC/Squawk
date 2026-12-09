import { Suspense, lazy } from "react";
import Banners from "./Banners";
import Controls from "./Controls";
import DetailsPanel from "./DetailsPanel";
import FilterChips from "./FilterChips";
import Footer, { Toasts } from "./Footer";
import InstallPrompt from "./InstallPrompt";
import Legend from "./Legend";
import MapView from "./MapView";
import PresetChips from "./PresetChips";
import TopBar from "./TopBar";
import { CITIES } from "../config";
import { useDeadReckoning } from "../hooks/useDeadReckoning";
import { useFlightPolling } from "../hooks/useFlightPolling";
import { useSelection } from "../hooks/useSelection";
import { useAppStore } from "../store";

// Lazy-loaded dialog (spec Section 12: keep the initial bundle small).
const SettingsDialog = lazy(() => import("./SettingsDialog"));

/** Empty-area state: quiet chip with two busy-region shortcuts (spec 8). */
function EmptyState() {
  const map = useAppStore((s) => s.map);
  const planeCount = useAppStore((s) => s.planeCount);
  const lastUpdate = useAppStore((s) => s.lastUpdate);
  const hint = useAppStore((s) => s.hint);
  if (hint !== null || lastUpdate === null || planeCount > 0) return null;

  const jump = (cityName: string): void => {
    const city = CITIES.find((c) => c.name === cityName);
    if (city && map) {
      map.flyTo({ center: [city.lon, city.lat], zoom: 7, duration: 1500 });
    }
  };

  return (
    <div className="empty-chip" role="status">
      <span>No aircraft in view. Try a busier region.</span>
      <button type="button" className="fchip" onClick={() => jump("London")}>
        London
      </button>
      <button type="button" className="fchip" onClick={() => jump("Dubai")}>
        Dubai
      </button>
    </div>
  );
}

/** Live map shell: top bar, banners, filters, map, controls, details. */
export default function MapShell() {
  useFlightPolling();
  useDeadReckoning();
  useSelection();
  const hint = useAppStore((s) => s.hint);
  const selectedHex = useAppStore((s) => s.selectedHex);
  const settingsOpen = useAppStore((s) => s.settingsOpen);

  return (
    <div className="app">
      <MapView />
      <div className="topstack">
        <TopBar />
        <Banners />
        <FilterChips />
      </div>
      {hint !== null && (
        <div className="hint-chip mono" role="status">
          {hint}
        </div>
      )}
      <PresetChips />
      <EmptyState />
      <Legend />
      {/* key: fresh panel state per selection. Controls come after the panel
          so CSS can lift them above the mobile sheet via sibling selectors. */}
      <DetailsPanel key={selectedHex ?? "none"} />
      <Controls />
      <InstallPrompt />
      <Footer />
      <Toasts />
      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsDialog />
        </Suspense>
      )}
    </div>
  );
}
