import HeroGlobe from "./HeroGlobe";
import Ticker from "./Ticker";
import { APP_NAME, GITHUB_URL } from "../config";

const FEATURES = [
  {
    title: "Live positions",
    body: "Browser polls open ADS-B feeds (airplanes.live, adsb.lol) for the area you are looking at, every 10 seconds, with automatic failover.",
  },
  {
    title: "Tap for details",
    body: "Live stats instantly, then aircraft type, owner, route and an airframe photo fill in from free community databases — always credited.",
  },
  {
    title: "3D globe",
    body: "MapLibre globe with a lime wireframe graticule, altitude-coloured icons and smooth dead-reckoned movement between updates.",
  },
  {
    title: "Installable PWA",
    body: "Adds to your home screen on Android Chrome and works as a standalone app. Offline shell with a clear banner when live data is unavailable.",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Look anywhere",
    body: "Pan the globe. Squawk fetches live traffic for the visible area — up to a 250 nm radius per request.",
  },
  {
    n: "02",
    title: "Watch planes move",
    body: "Positions update every 10 seconds; between updates each plane glides forward along its heading and speed.",
  },
  {
    n: "03",
    title: "Tap a plane",
    body: "Stats first, then route, type and photo with attribution — or a clean silhouette when no photo exists.",
  },
];

const STACK = ["Vite", "React", "TypeScript", "MapLibre GL", "Zustand", "PWA"];

/** Marketing landing page (reference UI), with the live map at /app. */
export default function LandingPage() {
  return (
    <div className="landing">
      <header className="nav">
        <a className="nav__cta" href="/app">
          Open map
        </a>
        <a className="nav__logo" href="/" aria-label={`${APP_NAME} home`}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              fill="var(--accent)"
              d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"
            />
          </svg>
          <span className="nav__wordmark">{APP_NAME}</span>
        </a>
        <nav className="nav__side nav__links" aria-label="Sections">
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer">
            GitHub
          </a>
        </nav>
      </header>

      <section className="hero">
        <div className="hero__globe">
          <HeroGlobe />
        </div>

        <div className="hero__content">
          <p className="hero__eyebrow mono">
            <span className="hero__eyebrow-dot" aria-hidden="true" />
            Live ADS-B traffic
          </p>

          <h1 className="hero__title">
            <span className="hero__title-light">Every plane in the sky,</span>
            <span className="hero__title-bold">
              live on <span className="hero__title-mono">{APP_NAME}</span>.
            </span>
          </h1>

          <dl className="hero__stats">
            <div className="hero__stat">
              <dt className="hero__stat-value">10s</dt>
              <dd className="hero__stat-label">Update rate</dd>
            </div>
            <div className="hero__stat">
              <dt className="hero__stat-value">250nm</dt>
              <dd className="hero__stat-label">Live radius</dd>
            </div>
            <div className="hero__stat">
              <dt className="hero__stat-value">0</dt>
              <dd className="hero__stat-label">Cost &amp; keys</dd>
            </div>
          </dl>

          <div className="hero__cta">
            <a className="btn" href="/app">
              Open live map
            </a>
            <a
              className="btn btn--ghost"
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
            >
              View source
            </a>
          </div>
        </div>

        <Ticker />
      </section>

      <section className="section" id="features">
        <p className="label">Features</p>
        <h2 className="section__title">Built for plane spotters.</h2>
        <div className="cards">
          {FEATURES.map((f) => (
            <article key={f.title} className="card">
              <h3 className="card__title">{f.title}</h3>
              <p className="card__body">{f.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section" id="how">
        <p className="label">How it works</p>
        <h2 className="section__title">From receiver to screen.</h2>
        <div className="steps">
          {STEPS.map((s) => (
            <div key={s.n} className="step">
              <span className="step__n mono">{s.n}</span>
              <h3 className="step__title">{s.title}</h3>
              <p className="step__body">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section section--stack">
        <p className="label">Tech stack</p>
        <ul className="stack">
          {STACK.map((t) => (
            <li key={t} className="stack__chip mono">
              {t}
            </li>
          ))}
        </ul>
      </section>

      <section className="cta">
        <h2 className="cta__title">Ready for takeoff?</h2>
        <p className="cta__body">
          Free, open source, no accounts. Open the map and tap the first plane you see.
        </p>
        <a className="btn" href="/app">
          Open live map
        </a>
      </section>

      <footer className="landing__footer">
        <p>
          Live data:{" "}
          <a href="https://airplanes.live" target="_blank" rel="noreferrer">
            airplanes.live
          </a>
          ,{" "}
          <a href="https://adsb.lol" target="_blank" rel="noreferrer">
            adsb.lol
          </a>{" "}
          (ODbL). Details:{" "}
          <a href="https://www.adsbdb.com" target="_blank" rel="noreferrer">
            adsbdb
          </a>
          ,{" "}
          <a href="https://hexdb.io" target="_blank" rel="noreferrer">
            hexdb.io
          </a>
          . Photos:{" "}
          <a href="https://www.planespotters.net" target="_blank" rel="noreferrer">
            Planespotters.net
          </a>
          , airport-data.com.
        </p>
        <p>
          Map: ©{" "}
          <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">
            CARTO
          </a>
          , ©{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            OpenStreetMap
          </a>{" "}
          contributors. Not for navigation or safety use.
        </p>
        <p className="landing__license">
          <a href={GITHUB_URL} target="_blank" rel="noreferrer">
            {APP_NAME}
          </a>{" "}
          is MIT licensed. The data and photos remain under their providers&apos; terms.
        </p>
      </footer>
    </div>
  );
}
