import { useState } from "react";

const TICKS = ["0", "10k", "20k", "30k", "40k"];

/** Altitude colour legend (spec Section 8): gradient bar, collapsible. */
export default function Legend() {
  const [open, setOpen] = useState(true);

  return (
    <div className={open ? "legend" : "legend legend--collapsed"}>
      <button
        type="button"
        className="legend__toggle"
        aria-expanded={open}
        aria-label={open ? "Collapse altitude legend" : "Expand altitude legend"}
        onClick={() => setOpen(!open)}
      >
        <span className="label">Altitude</span>
        <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
          <path
            d={open ? "M6 14l6-6 6 6" : "M6 10l6 6 6-6"}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {open && (
        <div className="legend__body">
          <div className="legend__bar" aria-hidden="true" />
          <div className="legend__ticks" aria-hidden="true">
            {TICKS.map((t) => (
              <span key={t} className="mono">
                {t}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
