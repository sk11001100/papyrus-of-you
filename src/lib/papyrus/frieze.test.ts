import { describe, expect, it } from 'vitest';
import { composeFrieze, drawFrieze } from './frieze';
import { isWellFormed } from './testing';

const names = (seed: string, columns = 20) =>
  composeFrieze(seed, columns).map(([top, bottom]) => `${top.name}/${bottom.name}`);

describe('composeFrieze', () => {
  it('has one pair of signs per column', () => {
    expect(composeFrieze('ani', 20)).toHaveLength(20);
    expect(composeFrieze('ani', 0)).toEqual([]);
  });

  it('writes the same inscription for the same account, whatever the capitalisation', () => {
    expect(composeFrieze('Ani', 20)).toEqual(composeFrieze('ani', 20));
  });

  it('writes different inscriptions for different accounts', () => {
    expect(names('ani')).not.toEqual(names('hunefer'));
  });

  it('never puts a sign next to a copy of itself', () => {
    for (let n = 0; n < 50; n++) {
      const frieze = composeFrieze(`scribe-${n}`, 20);
      frieze.forEach(([top, bottom], i) => {
        expect(top.name).not.toBe(bottom.name);
        const left = frieze[i - 1];
        if (left) {
          expect(top.name).not.toBe(left[0].name);
          expect(bottom.name).not.toBe(left[1].name);
        }
      });
    }
  });

  it('uses all three pigments', () => {
    const colors = new Set(composeFrieze('ani', 20).flatMap(([top, bottom]) => [top.color, bottom.color]));
    expect(colors.size).toBe(3);
  });
});

describe('drawFrieze', () => {
  it('draws well-formed SVG with two signs per column', () => {
    const svg = drawFrieze(composeFrieze('ani', 20), { x: 20, y: 18, width: 1000, height: 100 });
    expect(isWellFormed(svg)).toBe(true);
    expect(svg.match(/<g transform="translate\(/g)).toHaveLength(40);
  });
});
