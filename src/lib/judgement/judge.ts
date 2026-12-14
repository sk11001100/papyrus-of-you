import type { WeighedPullRequest } from '@/lib/github';
import { rngFor } from '@/lib/seed';

/**
 * The feather of Ma'at, in changed lines. A pull request of about this size
 * is one a reviewer can still hold in their head, so it balances the scales.
 */
export const FEATHER = 200;

/** The beam never tips further than this, in degrees. */
export const MAX_TILT = 11;

export type Verdict = 'empty' | 'light' | 'balanced' | 'heavy' | 'grave' | 'devoured';

export interface Judgement {
  verdict: Verdict;
  /** Added plus deleted lines. Zero when there is nothing to weigh. */
  weight: number;
  /** Degrees. Positive: the pull request's pan sinks. Negative: the feather's pan sinks. */
  tilt: number;
  /** What Thoth writes down. */
  line: string;
  /** Whether Ammit, who eats what fails the weighing, snaps her jaws. */
  ammitWakes: boolean;
}

export interface Band {
  verdict: Verdict;
  /** The heaviest pull request that still gets this verdict, in changed lines. */
  upTo: number;
  /** How far the beam tips for the lightest and for the heaviest pull request of the band. */
  tilt: readonly [number, number];
}

/**
 * Each verdict owns a range of weights and a range of beam angles, so the
 * picture can never disagree with the words: "balanced" is always near level,
 * and anything Thoth sends back has visibly sunk.
 */
export const VERDICT_BANDS: readonly Band[] = [
  { verdict: 'light', upTo: FEATHER * 0.4, tilt: [-MAX_TILT, -4] },
  { verdict: 'balanced', upTo: FEATHER * 2.5, tilt: [-1.2, 1.2] },
  { verdict: 'heavy', upTo: FEATHER * 10, tilt: [4, 7.5] },
  { verdict: 'grave', upTo: FEATHER * 50, tilt: [8.5, MAX_TILT] },
];

const LINES: Record<Verdict, readonly string[]> = {
  empty: ['nothing to weigh.', 'no pull requests. a light heart.'],
  light: ['lighter than the feather.', 'approved. barely felt it.', 'LGTM. ship it.'],
  balanced: ['LGTM.', 'approved.', 'true of voice. approved.'],
  heavy: ['approved, with comments.', 'LGTM. split it next time.', 'nit: this is three PRs.'],
  grave: ['changes requested.', 'needs work. and a nap.', 'please split this up.'],
  devoured: ['Ammit has been fed.', 'not reviewed. devoured.', 'too heavy. Ammit, yours.'],
};

/** Said instead when a pull request that failed the weighing was merged regardless. */
const MERGED_ANYWAY: Partial<Record<Verdict, readonly string[]>> = {
  grave: ['changes requested. merged anyway.', 'merged before I finished.'],
  devoured: ['merged anyway. Ammit weeps.', 'merged on a Friday.'],
};

export function verdictFor(weight: number): Verdict {
  for (const band of VERDICT_BANDS) {
    if (weight <= band.upTo) return band.verdict;
  }
  return 'devoured';
}

/**
 * How far the beam tips, in degrees. Inside a verdict's band the scale is
 * logarithmic, like the difference between a typo fix and a rewrite: doubling
 * the weight always moves the beam by the same amount.
 */
export function tiltFor(weight: number): number {
  let from = 1;
  for (const band of VERDICT_BANDS) {
    if (weight <= band.upTo) {
      const [lightest, heaviest] = band.tilt;
      const position = Math.log(Math.max(weight, from) / from) / Math.log(band.upTo / from);
      const tilt = lightest + (heaviest - lightest) * position;
      return Math.round(tilt * 10) / 10 || 0;
    }
    from = band.upTo;
  }
  return MAX_TILT;
}

/**
 * Weighs a pull request against the feather.
 *
 * @param seed The account's login. It only chooses between equivalent wordings.
 */
export function judge(pullRequest: WeighedPullRequest | null, seed: string): Judgement {
  const rng = rngFor(seed, 'verdict');
  if (!pullRequest) {
    return {
      verdict: 'empty',
      weight: 0,
      tilt: -MAX_TILT,
      line: rng.pick(LINES.empty),
      ammitWakes: false,
    };
  }

  const weight = Math.max(0, pullRequest.additions) + Math.max(0, pullRequest.deletions);
  const verdict = verdictFor(weight);
  const merged = pullRequest.merged ? MERGED_ANYWAY[verdict] : undefined;
  return {
    verdict,
    weight,
    tilt: tiltFor(weight),
    line: rng.pick(merged ?? LINES[verdict]),
    ammitWakes: verdict === 'grave' || verdict === 'devoured',
  };
}

const NUMBER = new Intl.NumberFormat('en-US');
const COMPACT = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

/** Exact up to 99,999. Beyond that `120K` or `1.2M`, so the lettering still fits under the pan. */
function formatCount(value: number): string {
  return value < 100_000 ? NUMBER.format(value) : COMPACT.format(value);
}

/** `+4,812 −12`, with a real minus sign. */
export function formatDiff(pullRequest: Pick<WeighedPullRequest, 'additions' | 'deletions'>): string {
  return `+${formatCount(pullRequest.additions)} −${formatCount(pullRequest.deletions)}`;
}
