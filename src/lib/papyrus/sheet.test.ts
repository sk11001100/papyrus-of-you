import { describe, expect, it } from 'vitest';
import { drawSheet, tornEdge } from './sheet';
import { isWellFormed } from './testing';

const size = { width: 1200, height: 1000 };

const pointsOf = (path: string) =>
  path
    .slice(1, -1)
    .split('L')
    .map((pair) => pair.split(' ').map(Number) as [number, number]);

describe('tornEdge', () => {
  it('is a closed outline', () => {
    const edge = tornEdge('ani', size);
    expect(edge.startsWith('M')).toBe(true);
    expect(edge.endsWith('Z')).toBe(true);
  });

  it('tears the same account the same way, and other accounts differently', () => {
    expect(tornEdge('ani', size)).toBe(tornEdge('Ani', size));
    expect(tornEdge('ani', size)).not.toBe(tornEdge('hunefer', size));
  });

  it('stays on the canvas and near its border', () => {
    for (const seed of ['ani', 'hunefer', 'khufu', 'x'.repeat(39)]) {
      for (const [x, y] of pointsOf(tornEdge(seed, size))) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(size.width);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(size.height);
        const fromBorder = Math.min(x, y, size.width - x, size.height - y);
        expect(fromBorder).toBeLessThan(45);
      }
    }
  });
});

describe('drawSheet', () => {
  it('returns well-formed definitions and layers', () => {
    const { defs, layers } = drawSheet('ani', size);
    expect(isWellFormed(`<defs>${defs}</defs>${layers}`)).toBe(true);
  });

  it('defines everything its layers and the drawing refer to', () => {
    const { defs, layers } = drawSheet('ani', size);
    for (const [, id] of layers.matchAll(/url\(#([\w-]+)\)/g)) {
      expect(defs).toContain(`id="${id}"`);
    }
    expect(defs).toContain('id="edge"');
    expect(defs).toContain('id="weft"');
  });

  it('stains each sheet differently', () => {
    const seedOf = (login: string) => drawSheet(login, size).defs.match(/seed="(\d+)"/)?.[1];
    expect(seedOf('ani')).not.toBe(seedOf('hunefer'));
  });
});
