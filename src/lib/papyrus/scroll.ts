import type { Chronicle } from '@/lib/github';
import { judge, type Judgement } from '@/lib/judgement';
import { drawCartouche } from './cartouche';
import { writeCaptions, type Captions } from './captions';
import { drawAmmit, drawAnubis, drawAuthor, drawThoth, MANE_PATTERN } from './figures';
import { FRAKTUR, ITALIC, SMALL_CAPS } from './fonts.generated';
import { composeFrieze, drawFrieze } from './frieze';
import { INK, OCHRE, UMBER } from './palette';
import { CYCLE_SECONDS, drawScales, scalesStyles } from './scales';
import { drawSheet } from './sheet';
import { escapeXml, num } from './xml';

export const SCROLL_WIDTH = 1200;
export const SCROLL_HEIGHT = 1000;

/** The framed picture inside the sheet. */
const SCENE = { x: 80, y: 150, width: 1040, height: 540 };
const GROUND = 500;
const FRIEZE_COLUMNS = 20;

export interface Scroll {
  svg: string;
  /** The description of the picture, for an `alt` attribute. */
  alt: string;
  judgement: Judgement;
}

export interface ScrollOptions {
  /** The moment the scroll is drawn. Only the year is used. */
  now?: Date;
}

const FONT_FACES =
  `@font-face{font-family:Fi;font-style:italic;src:url(data:font/woff2;base64,${ITALIC}) format('woff2')}` +
  `@font-face{font-family:Fsc;src:url(data:font/woff2;base64,${SMALL_CAPS}) format('woff2')}` +
  `@font-face{font-family:Fk;src:url(data:font/woff2;base64,${FRAKTUR}) format('woff2')}` +
  `.f-i{font-family:Fi,Georgia,'Times New Roman',serif;font-style:italic}` +
  `.f-sc{font-family:Fsc,Georgia,'Times New Roman',serif}` +
  `.f-k{font-family:Fk,Georgia,'Times New Roman',serif}`;

/** Ammit's jaw snaps twice once the verdict is written. */
const JAW_STYLES =
  `@keyframes jaw{0%,60%{transform:rotate(0)}66%{transform:rotate(-16deg)}72%{transform:rotate(0)}78%{transform:rotate(-16deg)}84%,100%{transform:rotate(0)}}` +
  `.jaw{animation:jaw ${CYCLE_SECONDS}s linear infinite}`;

/** Anyone who asked their system for less motion gets the finished picture, standing still. */
const REDUCED_MOTION = `@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

/**
 * Thoth's verdict, written one letter at a time between 30% and 55% of the
 * cycle, and wiped when the scales reset. Each letter gets its own keyframes;
 * without animation every letter is simply there.
 */
function drawVerdict(line: string, x: number, y: number): { text: string; styles: string } {
  const letters = [...line];
  let styles = '';
  const spans = letters.map((letter, i) => {
    const appears = 30 + (25 * i) / Math.max(1, letters.length);
    styles += `@keyframes w${i}{0%,${num(appears)}%{fill-opacity:0}${num(appears + 0.6)}%,92%{fill-opacity:1}100%{fill-opacity:0}}`;
    return `<tspan style="animation:w${i} ${CYCLE_SECONDS}s linear infinite">${escapeXml(letter)}</tspan>`;
  });
  return {
    text: `<text x="${x}" y="${y}" class="f-i" font-size="20" fill="${OCHRE}" xml:space="preserve">${spans.join('')}</text>`,
    styles,
  };
}

/**
 * The username in Fraktur at the head of the sheet, flanked by two rules.
 * Long names are set smaller. Hyphens are set in small caps, because a
 * Fraktur hyphen looks like an equals sign.
 */
function drawHeading(login: string, captions: Captions): string {
  const middle = SCROLL_WIDTH / 2;
  const size = Math.min(64, 800 / (0.5 * login.length));
  const halfWidth = (login.length * size * 0.5) / 2;
  const gap = halfWidth + 28;
  const name = login
    .split('-')
    .map(escapeXml)
    .join(`<tspan class="f-sc" font-size="${num(size * 0.8)}">-</tspan>`);
  const small = (x: number, anchor: string, text: string) =>
    `<text x="${x}" y="112" class="f-sc" font-size="15" fill="${UMBER}" text-anchor="${anchor}" letter-spacing="3">${escapeXml(text)}</text>`;

  return (
    `<text x="${middle}" y="58" class="f-sc" font-size="15" fill="${UMBER}" text-anchor="middle" letter-spacing="5">THE PAPYRUS OF</text>` +
    `<text x="${middle}" y="122" class="f-k" font-size="${num(size)}" fill="${INK}" text-anchor="middle">${name}</text>` +
    small(96, 'start', captions.volume) +
    small(1104, 'end', captions.year) +
    `<path d="M96 124H${num(Math.max(200, middle - gap))}M${num(Math.min(1000, middle + gap))} 124H1104" stroke="${INK}" stroke-width=".8"/>`
  );
}

/** Title, ornament and the three sentences under the picture. */
function drawFooter(captions: Captions): string {
  const middle = SCROLL_WIDTH / 2;
  const story = captions.story
    .map(
      (sentence, i) =>
        `<text x="${middle}" y="${868 + i * 33}" class="f-i" font-size="22" fill="${INK}" text-anchor="middle">${escapeXml(sentence)}</text>`,
    )
    .join('');

  return (
    `<text x="${middle}" y="724" class="f-i" font-size="17" fill="${UMBER}" text-anchor="middle">${escapeXml(captions.plate)}</text>` +
    `<text x="${middle}" y="794" class="f-sc" font-size="50" fill="${OCHRE}" text-anchor="middle" letter-spacing="1">THE WEIGHING OF THE PULL REQUEST.</text>` +
    `<path d="M370 818H586M614 818H830" stroke="${INK}" stroke-width="1.2"/>` +
    `<path d="M370 822H580M620 822H830" stroke="${INK}" stroke-width=".6"/>` +
    `<path d="M600 812L607 820L600 828L593 820Z" fill="${INK}"/>` +
    story
  );
}

/**
 * Draws the scroll for one account: a complete, self-contained SVG document.
 * The same chronicle always gives the same scroll within a calendar year.
 */
export function renderScroll(chronicle: Chronicle, options: ScrollOptions = {}): Scroll {
  const { login } = chronicle;
  const judgement = judge(chronicle.heaviest, login);
  const captions = writeCaptions(chronicle, judgement, options.now ?? new Date());
  const sheet = drawSheet(login, { width: SCROLL_WIDTH, height: SCROLL_HEIGHT });
  const verdict = drawVerdict(judgement.line, 706, 186);
  const label = (x: number, y: number, text: string) =>
    `<text x="${x}" y="${y}" class="f-i" font-size="15" fill="${OCHRE}" text-anchor="middle">${escapeXml(text)}</text>`;

  const scene =
    `<rect x="8" y="8" width="${SCENE.width - 16}" height="${SCENE.height - 16}" fill="url(#weft)"/>` +
    drawFrieze(composeFrieze(login, FRIEZE_COLUMNS), { x: 20, y: 18, width: 1000, height: 100 }) +
    `<text x="1016" y="146" class="f-i" font-size="14" fill="${UMBER}" text-anchor="end">translation: “${escapeXml(captions.translation)}”</text>` +
    drawCartouche(login, { cx: 122, cy: 186, maxWidth: 168 }) +
    drawAuthor(120, GROUND) +
    label(120, 526, 'the author') +
    drawScales({
      x: 520,
      y: GROUND,
      tilt: judgement.tilt,
      load: captions.load && { ...captions.load, weight: judgement.weight },
    }) +
    drawAnubis(446, GROUND) +
    label(446, 526, captions.anubis) +
    drawThoth(790, GROUND) +
    verdict.text +
    drawAmmit(940, GROUND, judgement.ammitWakes) +
    label(900, 530, captions.ammit);

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SCROLL_WIDTH} ${SCROLL_HEIGHT}" width="${SCROLL_WIDTH}" height="${SCROLL_HEIGHT}" role="img" aria-label="${escapeXml(captions.alt)}">` +
    `<title>The Papyrus of ${escapeXml(login)}</title>` +
    `<desc>${escapeXml(captions.alt)}</desc>` +
    `<defs>` +
    `<style>${FONT_FACES}${scalesStyles(judgement.tilt)}${judgement.ammitWakes ? JAW_STYLES : ''}${verdict.styles}${REDUCED_MOTION}</style>` +
    sheet.defs +
    MANE_PATTERN +
    `</defs>` +
    `<g clip-path="url(#edge)">` +
    sheet.layers +
    // Multiplying the drawing onto the sheet lets the stains and fibres show
    // through the pigments, as they would through real paint.
    `<g style="mix-blend-mode:multiply">` +
    drawHeading(login, captions) +
    `<g transform="translate(${SCENE.x} ${SCENE.y})">` +
    `<rect width="${SCENE.width}" height="${SCENE.height}" fill="none" stroke="${INK}" stroke-width="2.6"/>` +
    `<rect x="7" y="7" width="${SCENE.width - 14}" height="${SCENE.height - 14}" fill="none" stroke="${INK}" stroke-width=".9"/>` +
    `<svg width="${SCENE.width}" height="${SCENE.height}" viewBox="0 0 ${SCENE.width} ${SCENE.height}" overflow="hidden">${scene}</svg>` +
    `</g>` +
    drawFooter(captions) +
    `</g>` +
    `</g>` +
    `</svg>`;

  return { svg, alt: captions.alt, judgement };
}
