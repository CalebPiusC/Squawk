import { Suspense, lazy } from "react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import ErrorBoundary from "./components/ErrorBoundary";
import LandingPage from "./landing/LandingPage";

// The map shell (MapLibre is the bulk of the JS) loads only when the
// live map is opened — keeps the landing page fast on mobile (spec 12).
const MapShell = lazy(() => import("./components/MapShell"));

/**
 * Tiny path router: the landing page lives at / and the live map at /app.
 * Deep links (?hex=) always open the map. No router dependency needed.
 */
function isMapPath(): boolean {
  const path = window.location.pathname;
  return (
    path.startsWith("/app") || new URLSearchParams(window.location.search).has("hex")
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      {isMapPath() ? (
        <Suspense
          fallback={
            <div className="error-screen" role="status">
              <p className="error-screen__title">Loading map…</p>
            </div>
          }
        >
          <MapShell />
        </Suspense>
      ) : (
        <LandingPage />
      )}
      <SpeedInsights />
    </ErrorBoundary>
  );
}
