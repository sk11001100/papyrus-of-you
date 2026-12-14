/** The seven pigments of the scroll. */
export const INK = '#2a1b0e';
export const SOOT = '#1c140c';
export const UMBER = '#5b3d22';
export const OCHRE = '#8e2b17';
export const TEAL = '#3f6e66';
export const CLAY = '#9a4a2c';
export const GOLD = '#b8863b';

/**
 * Bare papyrus. The drawing is multiplied onto the sheet, so white lets the
 * sheet show through: it is the colour of "nothing painted here".
 */
export const BARE = '#fff';

/** The pigments a scribe writes hieroglyphs in. */
export const GLYPH_COLORS = [INK, OCHRE, TEAL] as const;
export type GlyphColor = (typeof GLYPH_COLORS)[number];
