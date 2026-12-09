import { FILTERS } from "../lib/filters";
import { useAppStore } from "../store";

/**
 * Filter chip row (spec Section 6.8): All, Airliners, Light and small,
 * Helicopters, Military, Emergency + a ground toggle (default off).
 * Chips are real buttons; filtering is client-side on fetched data.
 */
export default function FilterChips() {
  const filter = useAppStore((s) => s.filter);
  const setFilter = useAppStore((s) => s.setFilter);
  const showGround = useAppStore((s) => s.settings.showGround);
  const updateSettings = useAppStore((s) => s.updateSettings);

  return (
    <div className="filters" role="toolbar" aria-label="Filters">
      {FILTERS.map((f) => (
        <button
          key={f.id}
          type="button"
          className={filter === f.id ? "fchip fchip--active" : "fchip"}
          aria-pressed={filter === f.id}
          onClick={() => setFilter(f.id)}
        >
          {f.label}
        </button>
      ))}
      <button
        type="button"
        className={showGround ? "fchip fchip--active" : "fchip"}
        aria-label="Show planes on ground"
        aria-pressed={showGround}
        onClick={() => updateSettings({ showGround: !showGround })}
      >
        On ground
      </button>
    </div>
  );
}
