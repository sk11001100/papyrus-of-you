import { BARE, type GlyphColor } from './palette';
import { num } from './xml';

/**
 * The developer's hieroglyphs. Each sign is drawn around the origin and fits
 * in a box of about 28 by 28 units.
 */
const SIGNS = {
  braces: (c) =>
    `<path d="M-5 -11Q-10 -11 -10 -5Q-10 0 -14 0Q-10 0 -10 5Q-10 11 -5 11M5 -11Q10 -11 10 -5Q10 0 14 0Q10 0 10 5Q10 11 5 11" fill="none" stroke="${c}" stroke-width="2.2"/>`,
  cup: (c) =>
    `<path d="M-9 -4H6V6Q6 11 -1 11Q-9 11 -9 5Z" fill="${c}"/>` +
    `<path d="M6 -1Q12 -1 12 3Q12 7 6 7M-5 -8q-2 -3 0 -5M0 -8q-2 -3 0 -5" fill="none" stroke="${c}" stroke-width="1.6"/>`,
  floppy: (c) =>
    `<path d="M-11 -11H8L11 -8V11H-11Z" fill="${c}"/>` +
    `<rect x="-6" y="-11" width="11" height="7" fill="${BARE}"/>` +
    `<rect x="-7" y="2" width="14" height="8" fill="${BARE}"/>`,
  cloud: (c) => `<path d="M-12 7Q-14 -1 -6 -1Q-5 -9 2 -8Q8 -11 10 -3Q15 -2 13 7Z" fill="${c}"/>`,
  semicolon: (c) =>
    `<circle cx="0" cy="-7" r="3.5" fill="${c}"/>` + `<path d="M-3 3H3Q3 10 -3 13Q0 9 -3 8Z" fill="${c}"/>`,
  cursor: (c) => `<path d="M-6 -12V9L-1 4L3 13L6 11L2 3L9 3Z" fill="${c}"/>`,
  eye: (c) =>
    `<path d="M-12 -2Q0 -11 12 -2Q0 6 -12 -2Z" fill="none" stroke="${c}" stroke-width="2"/>` +
    `<circle cx="0" cy="-2" r="3" fill="${c}"/>` +
    `<path d="M-3 4Q-4 12 2 12Q6 12 5 8M3 4L9 12" fill="none" stroke="${c}" stroke-width="1.8"/>`,
  bug: (c) =>
    `<path d="M-7 -11L-12 -15M7 -11L12 -15M-8 -3L-14 -5M8 -3L14 -5M-8 4L-14 7M8 4L14 7" stroke="${c}" stroke-width="1.6"/>` +
    `<ellipse cx="0" cy="1" rx="8" ry="11" fill="${c}"/>` +
    `<circle cx="0" cy="-11" r="4" fill="${c}"/>` +
    `<path d="M0 -8V12" stroke="${BARE}" stroke-width="1"/>`,
  gear: (c) =>
    `<path d="M0 0m-3 -12h6v4l4 2l3 -3l4 4l-3 3l2 4h4v6h-4l-2 4l3 3l-4 4l-3 -3l-4 2v4h-6v-4l-4 -2l-3 3l-4 -4l3 -3l-2 -4h-4v-6h4l2 -4l-3 -3l4 -4l3 3l4 -2z" fill="${c}" transform="scale(.85)"/>` +
    `<circle r="3.5" fill="${BARE}"/>`,
  branch: (c) =>
    `<circle cx="-6" cy="-9" r="3.4" fill="${c}"/>` +
    `<circle cx="-6" cy="10" r="3.4" fill="${c}"/>` +
    `<circle cx="7" cy="-3" r="3.4" fill="${c}"/>` +
    `<path d="M-6 -6V7M7 0Q7 6 -6 7" fill="none" stroke="${c}" stroke-width="2"/>`,
  laptop: (c) =>
    `<rect x="-10" y="-10" width="20" height="14" fill="none" stroke="${c}" stroke-width="2.2"/>` +
    `<path d="M-14 8H14L11 11H-11Z" fill="${c}"/>`,
  ankh: (c) =>
    `<ellipse cx="0" cy="-6" rx="5" ry="6.5" fill="none" stroke="${c}" stroke-width="2.6"/>` +
    `<path d="M-10 1H10M0 1V13" stroke="${c}" stroke-width="3"/>`,
  tag: (c) =>
    `<path d="M-6 -8L-13 0L-6 8M6 -8L13 0L6 8M3 -11L-3 11" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>`,
  hash: (c) => `<path d="M-4 -11L-7 11M6 -11L3 11M-11 -4H11M-12 4H10" fill="none" stroke="${c}" stroke-width="2.2"/>`,
  prompt: (c) =>
    `<path d="M-11 -8L-2 0L-11 8" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/>` +
    `<path d="M1 9H12" stroke="${c}" stroke-width="2.4"/>`,
  database: (c) =>
    `<path d="M-9 -8V8Q-9 12 0 12Q9 12 9 8V-8Z" fill="${c}"/>` +
    `<ellipse cx="0" cy="-8" rx="9" ry="4" fill="${c}"/>` +
    `<path d="M-9 -7Q-9 -3 0 -3Q9 -3 9 -7M-9 0Q-9 4 0 4Q9 4 9 0" fill="none" stroke="${BARE}" stroke-width="1.1"/>`,
  key: (c) =>
    `<circle cx="-6" cy="-6" r="5" fill="none" stroke="${c}" stroke-width="2.4"/>` +
    `<path d="M-2.5 -2.5L10 10M6 6L10 2M2 2L5.5 -1.5" fill="none" stroke="${c}" stroke-width="2.4"/>`,
  flask: (c) =>
    `<path d="M-4 -12H4M-2 -12V-3L-9 9Q-10 12 -7 12H7Q10 12 9 9L2 -3V-12" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M-5.5 4H5.5L8 9.5Q8.5 11 7 11H-7Q-8.5 11 -8 9.5Z" fill="${c}"/>`,
} satisfies Record<string, (color: GlyphColor) => string>;

export type GlyphName = keyof typeof SIGNS;

/** Every sign, in a fixed order that other modules may index into. */
export const GLYPH_NAMES = Object.keys(SIGNS) as readonly GlyphName[];

export interface Glyph {
  name: GlyphName;
  color: GlyphColor;
}

/** Draws one sign centred on (x, y). */
export function drawGlyph(glyph: Glyph, x: number, y: number, scale = 1): string {
  const transform =
    scale === 1 ? `translate(${num(x)} ${num(y)})` : `translate(${num(x)} ${num(y)}) scale(${num(scale)})`;
  return `<g transform="${transform}">${SIGNS[glyph.name](glyph.color)}</g>`;
}
