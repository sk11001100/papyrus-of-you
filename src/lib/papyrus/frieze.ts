import { rngFor, type Rng } from '@/lib/seed';
import { drawGlyph, GLYPH_NAMES, type Glyph } from './glyphs';
import { GLYPH_COLORS, INK } from './palette';
import { num } from './xml';

/** One column of the frieze: a sign above and a sign below. */
export type FriezeColumn = readonly [Glyph, Glyph];

/** Ink is used most, as on a real papyrus; red and green are accents. */
const COLOR_WEIGHTS = [0.45, 0.3, 0.25] as const;

function pickColor(rng: Rng): Glyph['color'] {
  let roll = rng.next();
  for (let i = 0; i < GLYPH_COLORS.length; i++) {
    roll -= COLOR_WEIGHTS[i] ?? 0;
    if (roll < 0) return GLYPH_COLORS[i]!;
  }
  return INK;
}

function pickGlyph(rng: Rng, avoid: ReadonlyArray<Glyph | undefined>): Glyph {
  const taken = new Set(avoid.map((glyph) => glyph?.name));
  const free = GLYPH_NAMES.filter((name) => !taken.has(name));
  return { name: rng.pick(free), color: pickColor(rng) };
}

/**
 * The band of hieroglyphs along the top of the scene. It is drawn from the
 * username, so every account gets its own inscription, and no sign ever
 * touches a copy of itself.
 */
export function composeFrieze(seed: string, columns: number): FriezeColumn[] {
  const rng = rngFor(seed, 'frieze');
  const frieze: FriezeColumn[] = [];
  for (let i = 0; i < columns; i++) {
    const left = frieze[i - 1];
    const top = pickGlyph(rng, [left?.[0]]);
    const bottom = pickGlyph(rng, [left?.[1], top]);
    frieze.push([top, bottom]);
  }
  return frieze;
}

export interface FriezeBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Draws the frieze as a ruled band: one cell per column, a double rule underneath. */
export function drawFrieze(frieze: readonly FriezeColumn[], box: FriezeBox): string {
  const pitch = box.width / frieze.length;
  const right = box.x + box.width;
  const bottom = box.y + box.height;
  const parts: string[] = [];

  let rules = '';
  for (let i = 0; i <= frieze.length; i++) {
    rules += `M${num(box.x + i * pitch)} ${num(box.y)}V${num(bottom)}`;
  }
  parts.push(`<path d="${rules}" stroke="${INK}" stroke-width="1"/>`);

  frieze.forEach(([top, lower], i) => {
    const cx = box.x + (i + 0.5) * pitch;
    parts.push(drawGlyph(top, cx, box.y + box.height * 0.28));
    parts.push(drawGlyph(lower, cx, box.y + box.height * 0.72));
  });

  parts.push(
    `<path d="M${num(box.x)} ${num(box.y)}H${num(right)}M${num(box.x)} ${num(bottom)}H${num(right)}M${num(box.x)} ${num(bottom + 6)}H${num(right)}" stroke="${INK}" stroke-width="1.2"/>`,
  );
  return parts.join('');
}
