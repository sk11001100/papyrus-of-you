import type { ChronicleErrorCode } from '@/lib/github';
import { truncate } from './captions';
import { drawAmmit, drawThoth, MANE_PATTERN } from './figures';
import { composeFrieze, drawFrieze } from './frieze';
import { cardDocument, drawFrame, drawHeading, SCROLL_WIDTH, sheetDocument, type SheetDocument } from './layout';
import { INK, OCHRE } from './palette';
import { escapeXml } from './xml';

export const LOST_HEIGHT = 640;

const FRAME = { x: 80, y: 150, width: 1040, height: 330 };
const GROUND = 306;

interface Notice {
  /** Lettered in capitals under the picture. */
  heading: string;
  /** What Thoth has to say about it, in two lines. */
  lines: (login: string) => [string, string];
}

const NOTICES: Record<ChronicleErrorCode, Notice> = {
  invalid_login: {
    heading: 'This name cannot be written.',
    lines: () => ['A GitHub username has letters, digits and single hyphens,', 'and at most thirty-nine of them.'],
  },
  not_found: {
    heading: 'This scroll is lost.',
    lines: (login) => [`The scribes searched every shelf for \u201c${login}\u201d.`, 'GitHub knows no user by that name.'],
  },
  rate_limited: {
    heading: 'The scribes are resting.',
    lines: () => ['GitHub has answered enough questions for now.', 'Come back in a little while.'],
  },
  upstream: {
    heading: 'The road to GitHub is closed.',
    lines: () => ['The messenger came back with nothing.', 'Try again in a moment.'],
  },
};

export interface LostScroll {
  svg: string;
  /** The same notice as a still share card, for link previews. Also an SVG. */
  card: string;
  alt: string;
}

/**
 * The scroll shown when the real one can't be drawn. It is still a picture,
 * because it usually ends up in an `<img>` tag, where an error page would
 * show as a broken image and explain nothing.
 */
export function renderLostScroll(code: ChronicleErrorCode, login: string): LostScroll {
  const notice = NOTICES[code];
  // A malformed login could be anything at all. Never letter it large.
  const name = code === 'invalid_login' ? 'nobody' : login;
  const [first, second] = notice.lines(truncate(login, 39));
  const alt = `${notice.heading} ${first} ${second} Thoth stands at the left with his pen. Ammit sleeps at the right.`;
  const middle = SCROLL_WIDTH / 2;
  const line = (y: number, text: string) =>
    `<text x="520" y="${y}" class="f-i" font-size="22" fill="${INK}" text-anchor="middle">${escapeXml(text)}</text>`;

  const scene =
    drawFrieze(composeFrieze(name, 20), { x: 20, y: 18, width: 1000, height: 100 }) +
    drawThoth(150, GROUND, { scale: 0.68, facing: 'right' }) +
    line(206, first) +
    line(240, second) +
    drawAmmit(930, GROUND, false, { scale: 0.8 });

  const document: SheetDocument = {
    seed: name,
    height: LOST_HEIGHT,
    title: notice.heading,
    alt,
    defs: MANE_PATTERN,
    drawing:
      drawHeading(name, 'VOL. \u2014', 'MISSING') +
      drawFrame(FRAME, scene) +
      `<text x="${middle}" y="560" class="f-sc" font-size="44" fill="${OCHRE}" text-anchor="middle" letter-spacing="1">${escapeXml(notice.heading.toUpperCase())}</text>` +
      `<path d="M370 584H586M614 584H830" stroke="${INK}" stroke-width="1.2"/>` +
      `<path d="M600 578L607 586L600 594L593 586Z" fill="${INK}"/>`,
  };

  return { svg: sheetDocument(document), card: cardDocument(document), alt };
}
