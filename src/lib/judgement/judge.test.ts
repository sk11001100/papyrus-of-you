import { describe, expect, it } from 'vitest';
import type { WeighedPullRequest } from '@/lib/github';
import { FEATHER, MAX_TILT, formatDiff, judge, tiltFor, verdictFor } from './judge';

const pr = (additions: number, deletions = 0, merged = false): WeighedPullRequest => ({
  number: 1503,
  repo: 'thebes/temple',
  additions,
  deletions,
  merged,
  createdAt: '2026-03-01T00:00:00Z',
});

describe('verdictFor', () => {
  it.each([
    [0, 'light'],
    [80, 'light'],
    [81, 'balanced'],
    [FEATHER, 'balanced'],
    [500, 'balanced'],
    [501, 'heavy'],
    [2_000, 'heavy'],
    [2_001, 'grave'],
    [10_000, 'grave'],
    [10_001, 'devoured'],
    [1_200_000, 'devoured'],
  ] as const)('%d changed lines is %s', (weight, verdict) => {
    expect(verdictFor(weight)).toBe(verdict);
  });
});

describe('tiltFor', () => {
  it('is level when the pull request weighs what the feather does', () => {
    expect(tiltFor(FEATHER)).toBe(0);
  });

  it('sinks the pull request when it is heavier, and the feather when it is lighter', () => {
    expect(tiltFor(1_000)).toBeGreaterThan(0);
    expect(tiltFor(50)).toBeLessThan(0);
  });

  it('never tips back as the weight grows', () => {
    let previous = -Infinity;
    for (let weight = 0; weight <= 20_000; weight += 7) {
      const tilt = tiltFor(weight);
      expect(tilt).toBeGreaterThanOrEqual(previous);
      previous = tilt;
    }
  });

  it('stops at the limit in both directions', () => {
    expect(tiltFor(FEATHER * 50)).toBe(MAX_TILT);
    expect(tiltFor(5_000_000)).toBe(MAX_TILT);
    expect(tiltFor(1)).toBe(-MAX_TILT);
    expect(tiltFor(0)).toBe(-MAX_TILT);
  });

  it('never returns negative zero', () => {
    expect(Object.is(tiltFor(FEATHER), -0)).toBe(false);
  });

  it('keeps the beam where the verdict says it is', () => {
    const expected = {
      light: [-MAX_TILT, -4],
      balanced: [-1.2, 1.2],
      heavy: [4, 7.5],
      grave: [8.5, MAX_TILT],
      devoured: [MAX_TILT, MAX_TILT],
    } as const;
    for (let weight = 0; weight <= 20_000; weight += 13) {
      const verdict = verdictFor(weight) as keyof typeof expected;
      const [low, high] = expected[verdict];
      expect(tiltFor(weight)).toBeGreaterThanOrEqual(low);
      expect(tiltFor(weight)).toBeLessThanOrEqual(high);
    }
  });

  it('shows a balanced pull request as level, whichever side of the feather it is on', () => {
    // A 119-line pull request once drew a clearly tilted beam under the words "the beam stayed level".
    expect(Math.abs(tiltFor(119))).toBeLessThan(1.5);
    expect(Math.abs(tiltFor(81))).toBeLessThan(1.5);
    expect(Math.abs(tiltFor(500))).toBeLessThan(1.5);
  });
});

describe('judge', () => {
  it('sends back the pull request from the plate this project began with', () => {
    const judgement = judge(pr(4_812, 12), 'ani');
    expect(judgement).toMatchObject({ verdict: 'grave', weight: 4_824, tilt: 9.9, ammitWakes: true });
  });

  it('lets an account with no pull requests pass', () => {
    const judgement = judge(null, 'ani');
    expect(judgement).toMatchObject({ verdict: 'empty', weight: 0, tilt: -MAX_TILT, ammitWakes: false });
  });

  it('leaves Ammit asleep for anything that passes', () => {
    for (const weight of [0, 50, 400, 1_500]) {
      expect(judge(pr(weight), 'ani').ammitWakes).toBe(false);
    }
  });

  it('gives the same account the same words every time', () => {
    expect(judge(pr(300), 'ani').line).toBe(judge(pr(300), 'Ani').line);
  });

  it('uses every wording across different accounts', () => {
    const lines = new Set<string>();
    for (let i = 0; i < 60; i++) lines.add(judge(pr(300), `scribe-${i}`).line);
    expect(lines.size).toBe(3);
  });

  it('notices when a failed pull request was merged anyway', () => {
    const merged = judge(pr(9_000, 0, true), 'ani').line;
    const open = judge(pr(9_000, 0, false), 'ani').line;
    expect(merged).toMatch(/merged/);
    expect(open).not.toMatch(/merged/);
  });

  it('keeps every line short enough for the space above Thoth', () => {
    for (const weight of [0, 50, 400, 1_500, 9_000, 90_000]) {
      for (const merged of [false, true]) {
        for (let i = 0; i < 40; i++) {
          expect(judge(pr(weight, 0, merged), `scribe-${i}`).line.length).toBeLessThanOrEqual(34);
        }
      }
    }
    expect(judge(null, 'ani').line.length).toBeLessThanOrEqual(34);
  });

  it('treats malformed negative counts as zero', () => {
    expect(judge(pr(-5, -5), 'ani').weight).toBe(0);
  });
});

describe('formatDiff', () => {
  it('groups thousands and uses a real minus sign', () => {
    expect(formatDiff(pr(4_812, 12))).toBe('+4,812 −12');
    expect(formatDiff(pr(99_999, 0))).toBe('+99,999 −0');
  });

  it('shortens counts of a hundred thousand and more', () => {
    expect(formatDiff(pr(100_000, 120_400))).toBe('+100K −120.4K');
    expect(formatDiff(pr(1_204_551, 998_221))).toBe('+1.2M −998.2K');
  });
});
