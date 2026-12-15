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

/** The sheet with the drawing on it, in the sheet's own coordinates. */
function drawOnSheet(layers: string, drawing: string): string {
  return (
    `<g clip-path="url(#edge)">` +
    layers +
    // Multiplying the drawing onto the sheet lets the stains and fibres show
    // through the pigments, as they would through real paint.
    `<g style="mix-blend-mode:multiply">${drawing}</g>` +
    `</g>`
  );
}

/** Wraps a drawing in a complete, self-contained SVG document on a papyrus sheet. */
export function sheetDocument({ seed, height, title, alt, styles = '', defs = '', drawing }: SheetDocument): string {
  const sheet = drawSheet(seed, { width: SCROLL_WIDTH, height });
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SCROLL_WIDTH} ${height}" width="${SCROLL_WIDTH}" height="${height}" role="img" aria-label="${escapeXml(alt)}">` +
    `<title>${escapeXml(title)}</title>` +
    `<desc>${escapeXml(alt)}</desc>` +
    `<defs><style>${FONT_STYLES}${styles}${REDUCED_MOTION}</style>${sheet.defs}${defs}</defs>` +
    drawOnSheet(sheet.layers, drawing) +
    `</svg>`
  );
}

/** The size link previews are shown at, nearly everywhere. */
export const CARD = { width: 1200, height: 630 } as const;

/** How much of a tall sheet a card shows: the heading and the whole framed picture. */
const CARD_SHOWS = 700;

/** The wall the sheet hangs on: the colour of the site. */
const NIGHT = '#140d07';

/**
 * A card is turned into a photograph on the server, by a renderer that takes
 * fonts from files, not from the document, and knows them by the names written
 * inside those files, capitals and all.
 */
const CARD_FONT_STYLES =
  `.f-i{font-family:'IM FELL English';font-style:italic}` +
  `.f-sc{font-family:'IM FELL English SC'}` +
  `.f-k{font-family:UnifrakturMaguntia}`;

/**
 * The same sheet as a share card: one still frame, on a dark wall, in the
 * shape link previews want. A sheet taller than the card is hung so that its
 * heading and picture show, and the rest runs off the bottom into shadow.
 *
 * Nothing moves, so `styles` are left out and every part rests in its final pose.
 */
export function cardDocument({ seed, height, title, alt, defs = '', drawing }: SheetDocument): string {
  const sheet = drawSheet(seed, { width: SCROLL_WIDTH, height });
  const shown = Math.min(height, CARD_SHOWS);
  const scale = Math.min(1, CARD.height / shown);
  const left = (CARD.width - SCROLL_WIDTH * scale) / 2;
  const runsOff = height * scale > CARD.height;
  // None of the three typefaces has a minus sign. A browser borrows one from
  // another font; here there is no other font, and the en dash is the same stroke.
  const lettered = drawing.replaceAll('\u2212', '\u2013');

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD.width} ${CARD.height}" width="${CARD.width}" height="${CARD.height}" role="img" aria-label="${escapeXml(alt)}">` +
    `<title>${escapeXml(title)}</title>` +
    `<defs><style>${CARD_FONT_STYLES}</style>${sheet.defs}${defs}` +
    `<linearGradient id="shadow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${NIGHT}" stop-opacity="0"/><stop offset="1" stop-color="${NIGHT}" stop-opacity=".85"/></linearGradient>` +
    `</defs>` +
    `<rect width="${CARD.width}" height="${CARD.height}" fill="${NIGHT}"/>` +
    `<g transform="translate(${num(left)} 0) scale(${num(scale)})">${drawOnSheet(sheet.layers, lettered)}</g>` +
    (runsOff ? `<rect y="${CARD.height - 44}" width="${CARD.width}" height="44" fill="url(#shadow)"/>` : '') +
    `</svg>`
  );
}
