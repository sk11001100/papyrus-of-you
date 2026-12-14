import { describe, expect, it } from 'vitest';
import { createTtlCache } from './cache';

function clock() {
  let time = 1_000;
  return { now: () => time, advance: (ms: number) => (time += ms) };
}

describe('createTtlCache', () => {
  it('returns what was stored until it expires', () => {
    const time = clock();
    const cache = createTtlCache<string>({ ttlMs: 100, maxEntries: 10, now: time.now });
    cache.set('ani', 'scroll');
    time.advance(99);
    expect(cache.get('ani')).toBe('scroll');
    time.advance(1);
    expect(cache.get('ani')).toBeUndefined();
    expect(cache.size).toBe(0);
  });

  it('lets one entry live shorter or longer than the rest', () => {
    const time = clock();
    const cache = createTtlCache<string>({ ttlMs: 100, maxEntries: 10, now: time.now });
    cache.set('short', 'a', 10);
    cache.set('long', 'b', 1_000);
    time.advance(500);
    expect(cache.get('short')).toBeUndefined();
    expect(cache.get('long')).toBe('b');
  });

  it('drops the least recently used entry when it is full', () => {
    const cache = createTtlCache<number>({ ttlMs: 1_000, maxEntries: 2 });
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.get('a')).toBe(1); // "a" is now fresher than "b"
    cache.set('c', 3);
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')).toBe(1);
    expect(cache.get('c')).toBe(3);
    expect(cache.size).toBe(2);
  });

  it('replaces a value stored under the same key', () => {
    const cache = createTtlCache<number>({ ttlMs: 1_000, maxEntries: 2 });
    cache.set('a', 1);
    cache.set('a', 2);
    expect(cache.get('a')).toBe(2);
    expect(cache.size).toBe(1);
  });

  it('can store undefined-like values such as null', () => {
    const cache = createTtlCache<null>({ ttlMs: 1_000, maxEntries: 2 });
    cache.set('a', null);
    expect(cache.get('a')).toBeNull();
  });
});
