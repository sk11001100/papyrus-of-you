import { describe, expect, it } from 'vitest';
import { hash, rngFor } from './seed';

describe('hash', () => {
  it('matches known FNV-1a values', () => {
    expect(hash('')).toBe(0x811c9dc5);
    expect(hash('a')).toBe(0xe40c292c);
    expect(hash('foobar')).toBe(0xbf9cf968);
  });
});

describe('rngFor', () => {
  const take = (seed: string, salt?: string) => {
    const rng = rngFor(seed, salt);
    return Array.from({ length: 8 }, () => rng.next());
  };

  it('repeats for the same seed', () => {
    expect(take('ani')).toEqual(take('ani'));
  });

  it('ignores the capitalisation of the seed, as GitHub does for logins', () => {
    expect(take('Ani')).toEqual(take('ani'));
  });

  it('differs between seeds and between salts', () => {
    expect(take('ani')).not.toEqual(take('hunefer'));
    expect(take('ani', 'frieze')).not.toEqual(take('ani', 'verdict'));
  });

  it('stays inside its ranges', () => {
    const rng = rngFor('ani');
    for (let i = 0; i < 500; i++) {
      const float = rng.next();
      expect(float).toBeGreaterThanOrEqual(0);
      expect(float).toBeLessThan(1);
      expect(rng.int(7)).toBeLessThan(7);
    }
  });

  it('spreads picks over the whole list', () => {
    const rng = rngFor('ani');
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) seen.add(rng.pick(['a', 'b', 'c', 'd']));
    expect(seen.size).toBe(4);
  });

  it('refuses an empty list', () => {
    expect(() => rngFor('ani').pick([])).toThrow();
  });
});
