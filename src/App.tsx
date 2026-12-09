import { APP_NAME, APP_TAGLINE } from "./config";

/** Placeholder shell — replaced in the map phase. */
export default function App() {
  return (
    <main className="boot">
      <div className="boot__mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="40" height="40">
          <path
            fill="var(--accent)"
            d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"
          />
        </svg>
      </div>
      <h1 className="boot__name">{APP_NAME}</h1>
      <p className="boot__tag">{APP_TAGLINE}</p>
    </main>
  );
}
