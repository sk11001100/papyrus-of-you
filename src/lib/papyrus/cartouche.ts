import { drawGlyph, GLYPH_NAMES, type Glyph } from './glyphs';
import { GLYPH_COLORS, INK } from './palette';
import { num } from './xml';

/** Every character a GitHub login can contain. */
const LETTERS = 'abcdefghijklmnopqrstuvwxyz0123456789-';

/**
 * The scribe's alphabet: each character of a login has one sign in one pigment.
 * There are more characters than signs, so the alphabet runs through the signs
 * in ink first, then again in red, then in green.
 */
export function signFor(char: string): Glyph | null {
  // `indexOf('')` is 0, which would read an empty string as the letter "a".
  const index = char.length === 1 ? LETTERS.indexOf(char.toLowerCase()) : -1;
  if (index < 0) return null;
  const turn = Math.floor(index / GLYPH_NAMES.length);
  return {
    name: GLYPH_NAMES[index % GLYPH_NAMES.length]!,
    color: GLYPH_COLORS[turn % GLYPH_COLORS.length]!,
  };
}

/** Spells a login in signs. Characters outside the alphabet are left out. */
export function spell(login: string): Glyph[] {
  return [...login].flatMap((char) => signFor(char) ?? []);
}

/** How many rows a name of this length is written in. */
export function rowsFor(length: number): number {
  if (length <= 9) return 1;
  if (length <= 20) return 2;
  return 3;
}

const SIGN_SIZE = 30;
const MAX_PITCH = 23;

export interface CartoucheBox {
  /** Centre of the cartouche. */
  cx: number;
  cy: number;
  /** The widest the row of signs may be. Long names shrink to fit. */
  maxWidth: number;
}

/**
 * A cartouche: the rope loop that protects a name, with the knot drawn as a
 * bar at its right end. Short names sit on one line; long ones wrap and shrink.
 */
export function drawCartouche(login: string, box: CartoucheBox): string {
  const signs = spell(login);
  if (signs.length === 0) return '';

  const rows = rowsFor(signs.length);
  const perRow = Math.ceil(signs.length / rows);
  const pitch = Math.min(MAX_PITCH, box.maxWidth / perRow);
  const scale = pitch / SIGN_SIZE;
  const rowHeight = pitch * 1.12;

  const inner = { width: perRow * pitch, height: rows * rowHeight };
  const pad = Math.max(5, pitch * 0.32);
  const width = inner.width + pad * 2;
  const height = inner.height + pad * 1.4;
  const left = box.cx - width / 2;
  const top = box.cy - height / 2;
  const radius = Math.min(height / 2, 16);

  const parts: string[] = [
    `<rect x="${num(left)}" y="${num(top)}" width="${num(width)}" height="${num(height)}" rx="${num(radius)}" fill="none" stroke="${INK}" stroke-width="2.2"/>`,
    `<rect x="${num(left + 3)}" y="${num(top + 3)}" width="${num(width - 6)}" height="${num(height - 6)}" rx="${num(Math.max(1, radius - 3))}" fill="none" stroke="${INK}" stroke-width=".7"/>`,
    `<path d="M${num(left + width + 4)} ${num(top - 1)}V${num(top + height + 1)}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  ];

  signs.forEach((sign, i) => {
    const row = Math.floor(i / perRow);
    const inThisRow = row === rows - 1 ? signs.length - perRow * (rows - 1) : perRow;
    const rowLeft = box.cx - (inThisRow * pitch) / 2;
    const x = rowLeft + ((i % perRow) + 0.5) * pitch;
    const y = box.cy - inner.height / 2 + (row + 0.5) * rowHeight;
    parts.push(drawGlyph(sign, x, y, scale));
  });

  return parts.join('');
}
