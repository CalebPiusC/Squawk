/**
 * Memory + localStorage TTL cache (spec Section 5.6) with a max entry count
 * (oldest dropped). All storage access is try/catch: blocked storage simply
 * falls back to memory.
 */

interface CacheEntry<T> {
  v: T;
  exp: number;
}

export class TtlCache<T> {
  private mem = new Map<string, CacheEntry<T>>();

  constructor(
    private storageKey: string,
    private maxEntries: number
  ) {
    this.hydrate();
  }

  get(key: string): T | undefined {
    const entry = this.mem.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.exp) {
      this.mem.delete(key);
      this.persist();
      return undefined;
    }
    return entry.v;
  }

  set(key: string, value: T, ttlMs: number): void {
    // Re-insert so recency drives eviction order.
    this.mem.delete(key);
    this.mem.set(key, { v: value, exp: Date.now() + ttlMs });
    while (this.mem.size > this.maxEntries) {
      const oldest = this.mem.keys().next();
      if (oldest.done) break;
      this.mem.delete(oldest.value);
    }
    this.persist();
  }

  private hydrate(): void {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return;
      const entries = JSON.parse(raw) as Array<[string, CacheEntry<T>]>;
      const now = Date.now();
      for (const [k, e] of entries) {
        if (e && typeof e.exp === "number" && e.exp > now) {
          this.mem.set(k, e);
        }
      }
    } catch {
      /* memory only */
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify([...this.mem]));
    } catch {
      /* memory only */
    }
  }
}

/** Shared TTLs (spec Section 5.6). */
export const TTL = {
  aircraftInfo: 7 * 24 * 60 * 60 * 1000, // 7 days
  route: 30 * 60 * 1000, // 30 minutes
  photo: 24 * 60 * 60 * 1000, // 24 hours
  miss: 10 * 60 * 1000, // cache 404s for 10 minutes
} as const;
