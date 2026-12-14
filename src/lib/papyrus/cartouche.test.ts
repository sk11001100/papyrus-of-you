import { describe, expect, it } from 'vitest';
import { drawCartouche, rowsFor, signFor, spell } from './cartouche';
import { isWellFormed } from './testing';

const LETTERS = 'abcdefghijklmnopqrstuvwxyz0123456789-';
const box = { cx: 130, cy: 180, maxWidth: 170 };

describe('signFor', () => {
  it('gives every character of a login its own sign and pigment', () => {
    const seen = new Set([...LETTERS].map((char) => JSON.stringify(signFor(char))));
    expect(seen.size).toBe(LETTERS.length);
  });

  it('reads capitals as small letters', () => {
    expect(signFor('K')).toEqual(signFor('k'));
  });

  it('has no sign for anything else', () => {
    expect(signFor('_')).toBeNull();
    expect(signFor('é')).toBeNull();
    expect(signFor('')).toBeNull();
  });
});

describe('spell', () => {
  it('writes one sign per character', () => {
    expect(spell('sk11001100')).toHaveLength(10);
  });

  it('writes the same character the same way each time', () => {
    const [first, second] = spell('aa');
    expect(first).toEqual(second);
  });

  it('skips what it cannot write', () => {
    expect(spell('a_b')).toHaveLength(2);
  });
});

describe('rowsFor', () => {
  it.each([
    [1, 1],
    [9, 1],
    [10, 2],
    [20, 2],
    [21, 3],
    [39, 3],
  ])('writes %d signs in %d row(s)', (length, rows) => {
    expect(rowsFor(length)).toBe(rows);
  });
});

describe('drawCartouche', () => {
  it.each(['a', 'ani', 'sk11001100', 'a-very-long-github-username-1234', 'x'.repeat(39)])(
    'draws %s as well-formed SVG with every sign inside the allowed width',
    (login) => {
      const svg = drawCartouche(login, box);
      expect(isWellFormed(svg)).toBe(true);

      const xs = [...svg.matchAll(/<g transform="translate\(([\d.-]+) /g)].map((match) => Number(match[1]));
      expect(xs).toHaveLength(login.length);
      expect(Math.min(...xs)).toBeGreaterThanOrEqual(box.cx - box.maxWidth / 2);
      expect(Math.max(...xs)).toBeLessThanOrEqual(box.cx + box.maxWidth / 2);
    },
  );

  it('draws nothing when there is nothing to spell', () => {
    expect(drawCartouche('___', box)).toBe('');
  });
});
