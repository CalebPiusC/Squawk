import LandingPage from "./landing/LandingPage";
import MapShell from "./components/MapShell";

/**
 * Tiny path router: the landing page lives at / and the live map at /app.
 * Deep links (?hex=) always open the map. No router dependency needed.
 */
function isMapPath(): boolean {
  const path = window.location.pathname;
  return path.startsWith("/app") || window.location.search.includes("hex=");
}

export default function App() {
  return isMapPath() ? <MapShell /> : <LandingPage />;
}
