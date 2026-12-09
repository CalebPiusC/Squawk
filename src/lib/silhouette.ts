/** Silhouette choice from emitter category (spec Section 5.5). */
export type SilhouetteKind = "airliner" | "helicopter" | "small";

/** A1 light, A2 small, A3-A5 airliners, A7 helicopter; default airliner. */
export function silhouetteKind(plane: { category?: string }): SilhouetteKind {
  const c = plane.category ?? "";
  if (c === "A7") return "helicopter";
  if (c === "A1" || c === "A2" || c.startsWith("B") || c.startsWith("C")) {
    return "small";
  }
  return "airliner";
}
