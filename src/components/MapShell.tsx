import Controls from "./Controls";
import Footer, { Toasts } from "./Footer";
import MapView from "./MapView";

/** Live map shell: map fills the screen, controls bottom-right, credits footer. */
export default function MapShell() {
  return (
    <div className="app">
      <MapView />
      <Controls />
      <Footer />
      <Toasts />
    </div>
  );
}
