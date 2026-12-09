/** Inline SVG silhouettes: the always-available photo fallback (spec 5.5). */
import type { SilhouetteKind } from "../lib/silhouette";

function Airliner() {
  return (
    <svg viewBox="0 0 240 120" className="silhouette__svg" aria-hidden="true">
      <path
        fill="currentColor"
        d="M22 66c8-4 22-6 34-6h6l24-26c3-3 8-5 12-5h12l-14 22h32l16-14h10l-8 16 10 6c2-6 5-11 10-11 3 0 5 2 5 6 0 6-5 13-11 15-8 3-18 4-30 4h-8L78 104h-12l8-22H56c-8 0-18 2-24 5-6 3-10 2-12-2-2-5 0-14 2-19z"
      />
    </svg>
  );
}

function Helicopter() {
  return (
    <svg viewBox="0 0 240 120" className="silhouette__svg" aria-hidden="true">
      <g fill="currentColor">
        <rect x="46" y="24" width="128" height="5" rx="2.5" />
        <rect x="106" y="16" width="6" height="22" rx="3" />
        <path d="M62 48c4-12 16-20 34-20h20c14 0 26 10 26 24v6h34c6 0 10 3 10 7 0 5-5 8-12 8h-42l-14 12H92l-8-12H70c-8 0-14-6-14-14 0-5 2-9 6-11z" />
        <rect x="176" y="52" width="34" height="6" rx="3" />
        <rect x="200" y="34" width="6" height="30" rx="3" />
        <path d="M84 74h52l8 12H76z" />
      </g>
    </svg>
  );
}

function Small() {
  return (
    <svg viewBox="0 0 240 120" className="silhouette__svg" aria-hidden="true">
      <g fill="currentColor">
        <path d="M40 62c10-5 30-8 46-8h40l30-20h12l-16 18h24c10 0 18 3 18 8 0 4-4 8-14 8h-28l-30 18h-12l12-16h-40c-12 0-24 2-32 5-8 4-14 2-16-3-2-5 2-15 4-20z" />
        <rect x="28" y="38" width="5" height="26" rx="2.5" />
      </g>
    </svg>
  );
}

/** Photo-area fallback: silhouette + 'No photo available' (spec Section 8). */
export default function Silhouettes({ kind }: { kind: SilhouetteKind }) {
  return (
    <div className="silhouette">
      {kind === "helicopter" ? (
        <Helicopter />
      ) : kind === "small" ? (
        <Small />
      ) : (
        <Airliner />
      )}
    </div>
  );
}
