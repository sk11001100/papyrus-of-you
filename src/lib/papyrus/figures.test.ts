import { describe, expect, it } from 'vitest';
import { drawAmmit, drawAnubis, drawAuthor, drawThoth, MANE_PATTERN } from './figures';
import { isWellFormed } from './testing';

describe('figures', () => {
  it.each([
    ['the author', drawAuthor(120, 500)],
    ['Anubis', drawAnubis(446, 500)],
    ['Thoth', drawThoth(790, 500)],
    ['Ammit awake', drawAmmit(940, 500, true)],
    ['Ammit asleep', drawAmmit(940, 500, false)],
    ['the mane pattern', MANE_PATTERN],
  ])('draws %s as well-formed SVG', (_name, svg) => {
    expect(isWellFormed(svg)).toBe(true);
  });

  it('stands each figure where it is told to', () => {
    expect(drawAuthor(120, 500).startsWith('<g transform="translate(120 500)">')).toBe(true);
    expect(drawThoth(790, 500).startsWith('<g transform="translate(790 500) scale(-1 1)">')).toBe(true);
  });

  it('lets Ammit snap her jaws only when she is awake', () => {
    expect(drawAmmit(0, 0, true)).toContain('class="jaw"');
    expect(drawAmmit(0, 0, false)).not.toContain('class="jaw"');
  });

  it('shuts her eye when she sleeps', () => {
    expect(drawAmmit(0, 0, true)).toContain('<circle cx="-44" cy="-102"');
    expect(drawAmmit(0, 0, false)).not.toContain('<circle cx="-44" cy="-102"');
  });
});
