export interface TtlCacheOptions {
  /** How long an entry lives, in milliseconds, unless `set` is given another time. */
  ttlMs: number;
  /** When there are more entries than this, the least recently used one is dropped. */
  maxEntries: number;
  /** Replaceable for tests. */
  now?: () => number;
}

export interface TtlCache<T> {
  get(key: string): T | undefined;
  set(key: string, value: T, ttlMs?: number): void;
  readonly size: number;
}

/**
 * A small in-memory cache with expiry and a size limit. It only lives as long
 * as the server process, which is all it needs to: it saves GitHub requests
 * between the moments a CDN decides to ask again.
 */
export function createTtlCache<T>({ ttlMs, maxEntries, now = Date.now }: TtlCacheOptions): TtlCache<T> {
  // A Map remembers insertion order, so its first key is always the stalest.
  const entries = new Map<string, { value: T; expires: number }>();

  return {
    get(key) {
      const entry = entries.get(key);
      if (!entry) return undefined;
      if (entry.expires <= now()) {
        entries.delete(key);
        return undefined;
      }
      entries.delete(key);
      entries.set(key, entry);
      return entry.value;
    },
    set(key, value, ttl = ttlMs) {
      entries.delete(key);
      entries.set(key, { value, expires: now() + ttl });
      while (entries.size > maxEntries) {
        const stalest = entries.keys().next().value;
        if (stalest === undefined) break;
        entries.delete(stalest);
      }
    },
    get size() {
      return entries.size;
    },
  };
}
