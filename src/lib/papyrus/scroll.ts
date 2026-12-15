import type { Chronicle } from '@/lib/github';
import { judge, type Judgement } from '@/lib/judgement';
import { drawCartouche } from './cartouche';
import { writeCaptions, type Captions } from './captions';
import { drawAmmit, drawAnubis, drawAuthor, drawThoth, MANE_PATTERN } from './figures';
import { composeFrieze, drawFrieze } from './frieze';
import { cardDocument, drawFrame, drawHeading, SCROLL_WIDTH, sheetDocument, type SheetDocument } from './layout';
import { INK, OCHRE, UMBER } from './palette';
import { CYCLE_SECONDS, drawScales, scalesStyles } from './scales';
import { escapeXml, num } from './xml';

export const SCROLL_HEIGHT = 1000;

/** The framed picture inside the sheet. */
const SCENE = { x: 80, y: 150, width: 1040, height: 540 };
const GROUND = 500;
const FRIEZE_COLUMNS = 20;

export interface Scroll {
  svg: string;
  /** The same scroll as a still share card, for link previews. Also an SVG. */
  card: string;
  /** The description of the picture, for an `alt` attribute. */
  alt: string;
  judgement: Judgement;
}

export interface ScrollOptions {
  /** The moment the scroll is drawn. Only the year is used. */
  now?: Date;
}

/** Ammit's jaw snaps twice once the verdict is written. */
const JAW_STYLES =
  `@keyframes jaw{0%,60%{transform:rotate(0)}66%{transform:rotate(-16deg)}72%{transform:rotate(0)}78%{transform:rotate(-16deg)}84%,100%{transform:rotate(0)}}` +
  `.jaw{animation:jaw ${CYCLE_SECONDS}s linear infinite}`;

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
  const verdict = drawVerdict(judgement.line, 706, 186);
  const label = (x: number, y: number, text: string) =>
    `<text x="${x}" y="${y}" class="f-i" font-size="15" fill="${OCHRE}" text-anchor="middle">${escapeXml(text)}</text>`;

  const scene =
    drawFrieze(composeFrieze(login, FRIEZE_COLUMNS), { x: 20, y: 18, width: 1000, height: 100 }) +
    `<text x="1016" y="146" class="f-i" font-size="14" fill="${UMBER}" text-anchor="end">translation: \u201c${escapeXml(captions.translation)}\u201d</text>` +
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

  const document: SheetDocument = {
    seed: login,
    height: SCROLL_HEIGHT,
    title: `The Papyrus of ${login}`,
    alt: captions.alt,
    styles: scalesStyles(judgement.tilt) + (judgement.ammitWakes ? JAW_STYLES : '') + verdict.styles,
    defs: MANE_PATTERN,
    drawing: drawHeading(login, captions.volume, captions.year) + drawFrame(SCENE, scene) + drawFooter(captions),
  };

  return { svg: sheetDocument(document), card: cardDocument(document), alt: captions.alt, judgement };
}
