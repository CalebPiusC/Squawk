import Banners from "./Banners";
import Controls from "./Controls";
import DetailsPanel from "./DetailsPanel";
import FilterChips from "./FilterChips";
import Footer, { Toasts } from "./Footer";
import MapView from "./MapView";
import PresetChips from "./PresetChips";
import TopBar from "./TopBar";
import { useDeadReckoning } from "../hooks/useDeadReckoning";
import { useFlightPolling } from "../hooks/useFlightPolling";
import { useSelection } from "../hooks/useSelection";
import { useAppStore } from "../store";

/** Live map shell: top bar, banners, filters, map, controls, details. */
export default function MapShell() {
  useFlightPolling();
  useDeadReckoning();
  useSelection();
  const hint = useAppStore((s) => s.hint);
  const selectedHex = useAppStore((s) => s.selectedHex);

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
      <Footer />
      <Toasts />
    </div>
  );
}
