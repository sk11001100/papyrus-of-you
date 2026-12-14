import { describe, expect, it } from 'vitest';
import { drawGlyph, GLYPH_NAMES } from './glyphs';
import { GLYPH_COLORS, OCHRE } from './palette';
import { isWellFormed } from './testing';

describe('glyphs', () => {
  it('has enough signs to spell a login with the three pigments', () => {
    // 26 letters, 10 digits and the hyphen.
    expect(GLYPH_NAMES.length * GLYPH_COLORS.length).toBeGreaterThanOrEqual(37);
  });

  it.each(GLYPH_NAMES)('draws %s as well-formed SVG in the asked pigment', (name) => {
    const svg = drawGlyph({ name, color: OCHRE }, 10, 20);
    expect(isWellFormed(svg)).toBe(true);
    expect(svg).toContain(OCHRE);
    expect(svg.startsWith('<g transform="translate(10 20)">')).toBe(true);
  });

  it('adds a scale only when one is asked for', () => {
    expect(drawGlyph({ name: 'ankh', color: OCHRE }, 0, 0, 0.5)).toContain('translate(0 0) scale(0.5)');
    expect(drawGlyph({ name: 'ankh', color: OCHRE }, 0, 0)).not.toContain('scale');
  });
});
