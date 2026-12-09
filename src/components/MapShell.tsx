import { Suspense, lazy } from "react";
import Banners from "./Banners";
import Controls from "./Controls";
import DetailsPanel from "./DetailsPanel";
import FilterChips from "./FilterChips";
import Footer, { Toasts } from "./Footer";
import InstallPrompt from "./InstallPrompt";
import MapView from "./MapView";
import PresetChips from "./PresetChips";
import TopBar from "./TopBar";
import { useDeadReckoning } from "../hooks/useDeadReckoning";
import { useFlightPolling } from "../hooks/useFlightPolling";
import { useSelection } from "../hooks/useSelection";
import { useAppStore } from "../store";

// Lazy-loaded dialog (spec Section 12: keep the initial bundle small).
const SettingsDialog = lazy(() => import("./SettingsDialog"));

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
      <Controls />
      {/* key: fresh panel state per selection */}
      <DetailsPanel key={selectedHex ?? "none"} />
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
