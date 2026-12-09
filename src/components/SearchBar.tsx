import { useEffect, useRef, useState } from "react";
import { searchPlane } from "../lib/flightApi";
import { useAppStore } from "../store";

function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Search by callsign, registration or hex (spec Section 6.7).
 * Collapses to an icon on mobile; expanded by default on desktop.
 */
export default function SearchBar() {
  const map = useAppStore((s) => s.map);
  const pushToast = useAppStore((s) => s.pushToast);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const debounceRef = useRef(0);

  useEffect(() => () => window.clearTimeout(debounceRef.current), []);

  const runSearch = (q: string): void => {
    const trimmed = q.trim();
    if (trimmed === "" || busy) return;
    setBusy(true);
    void searchPlane(trimmed)
      .then((results) => {
        const p = results.find((x) => !x.onGround) ?? results[0];
        if (!p) {
          pushToast("Not found. It may be offline or outside receiver coverage.");
          return;
        }
        useAppStore.getState().mergePlanes([p]);
        map?.flyTo({ center: [p.lon, p.lat], zoom: 7, duration: 1500 });
        useAppStore.getState().select(p.hex);
        setExpanded(false);
      })
      .catch(() => {
        pushToast("Not found. It may be offline or outside receiver coverage.");
      })
      .finally(() => setBusy(false));
  };

  const onChange = (value: string): void => {
    setQuery(value);
    window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => runSearch(value), 400);
  };

  return (
    <div className={expanded ? "search search--open" : "search"}>
      <button
        type="button"
        className="search__toggle"
        aria-label={expanded ? "Close search" : "Open search"}
        onClick={() => setExpanded(!expanded)}
      >
        <IconSearch />
      </button>
      <input
        className="search__input mono"
        type="search"
        placeholder="Callsign, reg or hex"
        aria-label="Search flights by callsign, registration or hex"
        value={query}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            window.clearTimeout(debounceRef.current);
            runSearch(query);
          }
        }}
        tabIndex={expanded ? 0 : -1}
      />
    </div>
  );
}
