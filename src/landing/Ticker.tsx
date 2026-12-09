/** Scrolling news-style ticker strip, as in the reference UI. */

const ITEMS = [
  "live ADS-B feeds",
  "no API keys",
  "routes from adsbdb",
  "photos by planespotters",
  "3D globe by MapLibre",
  "installable PWA",
  "works offline",
  "built for plane spotters",
  "dead reckoning between polls",
  "altitude colours",
  "zero cost",
  "not for navigation",
];

function PlaneGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" className="ticker__glyph">
      <path
        fill="currentColor"
        d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"
      />
    </svg>
  );
}

function Run() {
  return (
    <div className="ticker__run" aria-hidden="true">
      {ITEMS.map((item) => (
        <span key={item} className="ticker__item">
          <PlaneGlyph />
          {item}
        </span>
      ))}
    </div>
  );
}

export default function Ticker() {
  return (
    <div className="ticker" role="presentation">
      <div className="ticker__track">
        <Run />
        <Run />
      </div>
    </div>
  );
}
