import Controls from "./Controls";
import Footer, { Toasts } from "./Footer";
import MapView from "./MapView";
import TopBar from "./TopBar";
import { useDeadReckoning } from "../hooks/useDeadReckoning";
import { useFlightPolling } from "../hooks/useFlightPolling";
import { useAppStore } from "../store";

/** Live map shell: top bar, map, controls, hint chip, credits footer. */
export default function MapShell() {
  useFlightPolling();
  useDeadReckoning();
  const hint = useAppStore((s) => s.hint);

  return (
    <div className="app">
      <MapView />
      <TopBar />
      {hint !== null && (
        <div className="hint-chip mono" role="status">
          {hint}
        </div>
      )}
      <Controls />
      <Footer />
      <Toasts />
    </div>
  );
}
