import Controls from "./components/Controls";
import Footer, { Toasts } from "./components/Footer";
import MapView from "./components/MapView";

/** App shell: map fills the screen, controls bottom-right, credits footer. */
export default function App() {
  return (
    <div className="app">
      <MapView />
      <Controls />
      <Footer />
      <Toasts />
    </div>
  );
}
