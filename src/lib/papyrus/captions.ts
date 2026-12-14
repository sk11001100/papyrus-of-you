import type { Chronicle } from '@/lib/github';
import { formatDiff, type Judgement, type Verdict } from '@/lib/judgement';
import { rngFor } from '@/lib/seed';

const NUMBER = new Intl.NumberFormat('en-US');

const NUMERALS: ReadonlyArray<readonly [number, string]> = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
  [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
];

/** Roman numerals for 1 to 3999. Anything else is returned in ordinary digits. */
export function roman(value: number): string {
  if (!Number.isInteger(value) || value < 1 || value > 3999) return String(value);
  let rest = value;
  let out = '';
  for (const [amount, numeral] of NUMERALS) {
    while (rest >= amount) {
      out += numeral;
      rest -= amount;
    }
  }
  return out;
}

/** Cuts text to at most `max` characters, ending in an ellipsis if anything was cut. */
export function truncate(text: string, max: number): string {
  const chars = [...text.trim()];
  if (chars.length <= max) return chars.join('');
  return `${chars.slice(0, max - 1).join('').trimEnd()}…`;
}

/** What the frieze "says", according to the scholar's note under it. */
const TRANSLATIONS = [
  'it works on my machine',
  'temporary fix, do not touch',
  'todo: write tests',
  'this should never happen',
  'the build was green when I left',
  'rebase first, ask questions later',
  "it's not a bug, it's an offering",
  'nobody reads the commit message',
  'works in staging',
  'one small refactor before lunch',
  'it compiled on the first try. be afraid.',
  'have you tried turning it off and on again',
] as const;

const OUTCOME: Record<Verdict, string> = {
  empty: 'A light heart passes. Ammit sleeps on.',
  light: 'It barely moved the beam. Thoth approved it.',
  balanced: 'The beam stayed level. Thoth approved it.',
  heavy: 'The pan sank a little. Thoth approved it, with comments.',
  grave: 'The pan sank. Thoth asked for changes.',
  devoured: 'The pan hit the floor. Ammit ate well.',
};

export interface Captions {
  /** `VOL. IX`: one volume per year on GitHub. */
  volume: string;
  /** The current year in Roman numerals. */
  year: string;
  /** The scholar's translation of the frieze. */
  translation: string;
  /** `Plate V. After the Papyrus of Ani…` */
  plate: string;
  /** Lettering under the left pan, or `null` when it is empty. */
  load: { title: string; detail: string } | null;
  anubis: string;
  ammit: string;
  /** Three sentences that tell the story of the plate. */
  story: [string, string, string];
  /** A full description of the picture for people who can't see it. */
  alt: string;
}

/** Writes every piece of text on the scroll. */
export function writeCaptions(chronicle: Chronicle, judgement: Judgement, now: Date): Captions {
  const { login, heaviest, pullRequestCount, sampled, joinedYear } = chronicle;
  const who = chronicle.name?.trim() ? truncate(chronicle.name, 36) : login;
  const year = now.getUTCFullYear();
  const repo = heaviest ? truncate(heaviest.repo, 38) : '';

  const opened =
    pullRequestCount === 0
      ? `${who} has not opened a pull request in public yet.`
      : `${who} has opened ${NUMBER.format(pullRequestCount)} pull ${pullRequestCount === 1 ? 'request' : 'requests'} in public since ${joinedYear}.`;

  let weighed: string;
  if (!heaviest) {
    weighed =
      pullRequestCount === 0
        ? 'So the scales hold nothing but the feather.'
        : 'The scribes could not unroll any of them today, so the pan is empty.';
  } else if (pullRequestCount <= 1) {
    weighed = `It is #${heaviest.number} in ${repo}, and it was weighed against a feather.`;
  } else if (sampled < pullRequestCount) {
    weighed = `The heaviest of the last ${sampled}, #${heaviest.number} in ${repo}, was weighed against a feather.`;
  } else {
    weighed = `The heaviest, #${heaviest.number} in ${repo}, was weighed against a feather.`;
  }

  const beam =
    judgement.verdict === 'empty'
      ? 'The left pan is empty and rises against the feather labelled LGTM.'
      : heaviest &&
        `In the left pan, pull request #${heaviest.number} in ${repo} (${formatDiff(heaviest)} lines) ${
          judgement.tilt > 1.5 ? 'sinks against' : judgement.tilt < -1.5 ? 'rises against' : 'balances'
        } the feather labelled LGTM.`;

  return {
    volume: `VOL. ${roman(Math.max(1, year - joinedYear))}`,
    year: roman(year),
    translation: rngFor(login, 'translation').pick(TRANSLATIONS),
    plate: `Plate ${roman(1 + rngFor(login, 'plate').int(30))}. After the Papyrus of Ani, Book of the Dead, c. 1250 BC.`,
    load: heaviest ? { title: `PR #${heaviest.number}`, detail: formatDiff(heaviest) } : null,
    anubis: 'Anubis, QA',
    ammit: judgement.ammitWakes ? 'Ammit, devourer of production' : 'Ammit, asleep',
    story: [opened, weighed, OUTCOME[judgement.verdict]],
    alt: [
      `The weighing of the pull request, for ${login}. After the Papyrus of Ani.`,
      `${who} stands at the left with one hand raised, under a cartouche that spells the username in hieroglyphs of braces, coffee cups, bugs and git branches.`,
      'Anubis kneels at the scales.',
      beam,
      `Thoth writes: ${judgement.line}`,
      judgement.ammitWakes ? 'Ammit snaps her jaws beside him.' : 'Ammit sleeps beside him.',
    ]
      .filter(Boolean)
      .join(' '),
  };
}
