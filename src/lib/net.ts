/** Fetch helpers that degrade gracefully on older browsers. */

/** AbortSignal.timeout() with a fallback for browsers without it. */
export function timeoutSignal(ms: number): AbortSignal | undefined {
  try {
    return typeof AbortSignal.timeout === "function"
      ? AbortSignal.timeout(ms)
      : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Best-effort host reachability probe. Uses no-cors so it resolves whenever
 * the host answers at all (the body is opaque and never read).
 */
export async function probeReachable(url: string): Promise<boolean> {
  try {
    await fetch(url, { mode: "no-cors", signal: timeoutSignal(6000) });
    return true;
  } catch {
    return false;
  }
}
