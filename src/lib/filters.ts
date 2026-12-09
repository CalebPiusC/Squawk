/**
 * Client-side filter rules (spec Section 6.8). Filtered-out planes are
 * removed from the map source, not merely hidden.
 */
import type { Plane } from "../types";

export type FilterKind =
  | "all"
  | "airliners"
  | "light"
  | "helicopters"
  | "military"
  | "emergency";

export const FILTERS: Array<{ id: FilterKind; label: string }> = [
  { id: "all", label: "All" },
  { id: "airliners", label: "Airliners" },
  { id: "light", label: "Light and small" },
  { id: "helicopters", label: "Helicopters" },
  { id: "military", label: "Military" },
  { id: "emergency", label: "Emergency" },
];

/** Airliner emitter categories (spec Section 6.8). */
function isAirlinerCategory(category: string | undefined): boolean {
  return category === "A3" || category === "A4" || category === "A5";
}

function isLightCategory(category: string | undefined): boolean {
  return category === "A1" || category === "A2";
}

/** Does this plane pass the active chip and the ground toggle? */
export function planePassesFilter(
  plane: Plane,
  filter: FilterKind,
  showGround: boolean
): boolean {
  if (plane.onGround && !showGround) return false;
  switch (filter) {
    case "all":
      return true;
    case "airliners":
      return isAirlinerCategory(plane.category);
    case "light":
      return isLightCategory(plane.category);
    case "helicopters":
      return plane.category === "A7";
    case "military":
      return plane.military;
    case "emergency":
      return plane.emergency;
  }
}
