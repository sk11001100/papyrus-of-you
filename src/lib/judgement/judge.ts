import type { WeighedPullRequest } from '@/lib/github';
import { rngFor } from '@/lib/seed';

/**
 * The feather of Ma'at, in changed lines. A pull request of about this size
 * is one a reviewer can still hold in their head, so it balances the scales.
 */
export const FEATHER = 400;

/** The beam never tips further than this, in degrees. */
export const MAX_TILT = 11;

/** A pull request this many times the feather pins the beam at `MAX_TILT`. */
const PINNED_AT = 12;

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

/** Upper bounds, in changed lines, for each verdict short of `devoured`. */
const LIMITS: ReadonlyArray<readonly [Verdict, number]> = [
  ['light', 80],
  ['balanced', 500],
  ['heavy', 2_000],
  ['grave', 10_000],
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
  for (const [verdict, limit] of LIMITS) {
    if (weight <= limit) return verdict;
  }
  return 'devoured';
}

/**
 * How far the beam tips. The scale is logarithmic, like the difference between
 * a typo fix and a rewrite: each tenfold step moves the beam by the same angle.
 */
export function tiltFor(weight: number): number {
  if (weight <= 0) return -MAX_TILT;
  const tilt = (MAX_TILT * Math.log10(weight / FEATHER)) / Math.log10(PINNED_AT);
  const clamped = Math.max(-MAX_TILT, Math.min(MAX_TILT, tilt));
  return Math.round(clamped * 10) / 10 || 0;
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
      tilt: tiltFor(0),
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
