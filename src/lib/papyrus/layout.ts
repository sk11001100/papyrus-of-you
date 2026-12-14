import { FRAKTUR, ITALIC, SMALL_CAPS } from './fonts.generated';
import { INK, UMBER } from './palette';
import { drawSheet } from './sheet';
import { escapeXml, num } from './xml';

/** Every scroll is this wide. Heights differ. */
export const SCROLL_WIDTH = 1200;

/** The three typefaces, embedded, and the classes that select them. */
const FONT_STYLES =
  `@font-face{font-family:Fi;font-style:italic;src:url(data:font/woff2;base64,${ITALIC}) format('woff2')}` +
  `@font-face{font-family:Fsc;src:url(data:font/woff2;base64,${SMALL_CAPS}) format('woff2')}` +
  `@font-face{font-family:Fk;src:url(data:font/woff2;base64,${FRAKTUR}) format('woff2')}` +
  `.f-i{font-family:Fi,Georgia,'Times New Roman',serif;font-style:italic}` +
  `.f-sc{font-family:Fsc,Georgia,'Times New Roman',serif}` +
  `.f-k{font-family:Fk,Georgia,'Times New Roman',serif}`;

/** Anyone who asked their system for less motion gets the finished picture, standing still. */
const REDUCED_MOTION = `@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

/**
 * A name in Fraktur at the head of the sheet, flanked by two rules, with a
 * small-caps note at each end. Long names are set smaller. Hyphens are set in
 * small caps, because a Fraktur hyphen looks like an equals sign.
 */
export function drawHeading(name: string, left: string, right: string): string {
  const middle = SCROLL_WIDTH / 2;
  const size = Math.min(64, 800 / (0.5 * name.length));
  const gap = (name.length * size * 0.5) / 2 + 28;
  const lettering = name
    .split('-')
    .map(escapeXml)
    .join(`<tspan class="f-sc" font-size="${num(size * 0.8)}">-</tspan>`);
  const note = (x: number, anchor: string, text: string) =>
    `<text x="${x}" y="112" class="f-sc" font-size="15" fill="${UMBER}" text-anchor="${anchor}" letter-spacing="3">${escapeXml(text)}</text>`;

  return (
    `<text x="${middle}" y="58" class="f-sc" font-size="15" fill="${UMBER}" text-anchor="middle" letter-spacing="5">THE PAPYRUS OF</text>` +
    `<text x="${middle}" y="122" class="f-k" font-size="${num(size)}" fill="${INK}" text-anchor="middle">${lettering}</text>` +
    note(96, 'start', left) +
    note(1104, 'end', right) +
    `<path d="M96 124H${num(Math.max(200, middle - gap))}M${num(Math.min(1000, middle + gap))} 124H1104" stroke="${INK}" stroke-width=".8"/>`
  );
}

/** A double-ruled frame with its own coordinate system, clipped to its border. */
export function drawFrame(box: { x: number; y: number; width: number; height: number }, content: string): string {
  return (
    `<g transform="translate(${box.x} ${box.y})">` +
    `<rect width="${box.width}" height="${box.height}" fill="none" stroke="${INK}" stroke-width="2.6"/>` +
    `<rect x="7" y="7" width="${box.width - 14}" height="${box.height - 14}" fill="none" stroke="${INK}" stroke-width=".9"/>` +
    `<svg width="${box.width}" height="${box.height}" viewBox="0 0 ${box.width} ${box.height}" overflow="hidden">` +
    `<rect x="8" y="8" width="${box.width - 16}" height="${box.height - 16}" fill="url(#weft)"/>` +
    content +
    `</svg>` +
    `</g>`
  );
}

export interface SheetDocument {
  /** Decides how the sheet is torn and stained. */
  seed: string;
  height: number;
  title: string;
  /** The description of the picture, for people who can't see it. */
  alt: string;
  /** Extra CSS, after the fonts. */
  styles?: string;
  /** Extra `<defs>` content. */
  defs?: string;
  /** The drawing. It is multiplied onto the sheet. */
  drawing: string;
}

/** Wraps a drawing in a complete, self-contained SVG document on a papyrus sheet. */
export function sheetDocument({ seed, height, title, alt, styles = '', defs = '', drawing }: SheetDocument): string {
  const sheet = drawSheet(seed, { width: SCROLL_WIDTH, height });
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SCROLL_WIDTH} ${height}" width="${SCROLL_WIDTH}" height="${height}" role="img" aria-label="${escapeXml(alt)}">` +
    `<title>${escapeXml(title)}</title>` +
    `<desc>${escapeXml(alt)}</desc>` +
    `<defs><style>${FONT_STYLES}${styles}${REDUCED_MOTION}</style>${sheet.defs}${defs}</defs>` +
    `<g clip-path="url(#edge)">` +
    sheet.layers +
    // Multiplying the drawing onto the sheet lets the stains and fibres show
    // through the pigments, as they would through real paint.
    `<g style="mix-blend-mode:multiply">${drawing}</g>` +
    `</g>` +
    `</svg>`
  );
}
