import type { Chronicle, WeighedPullRequest } from '@/lib/github';

/**
 * Made-up accounts, one for each verdict and a few awkward cases. The tests
 * and `npm run preview` both draw them, so neither needs to call GitHub.
 */

const ani: Chronicle = {
  login: 'ani',
  name: 'Ani the Scribe',
  joinedYear: 2017,
  publicRepos: 42,
  followers: 310,
  pullRequestCount: 128,
  sampled: 100,
  heaviest: {
    number: 1503,
    repo: 'thebes/temple',
    additions: 4812,
    deletions: 12,
    merged: false,
    createdAt: '2026-03-01T00:00:00Z',
  },
};

const pr = (additions: number, deletions: number, merged = true): WeighedPullRequest => ({
  ...ani.heaviest!,
  additions,
  deletions,
  merged,
});

export const SAMPLES = {
  /** The plate this project started from: +4,812 −12, changes requested. */
  grave: ani,
  light: { ...ani, login: 'nefertari', name: 'Nefertari', heaviest: pr(31, 4) },
  balanced: { ...ani, login: 'hunefer', name: null, pullRequestCount: 12, sampled: 12, heaviest: pr(260, 150) },
  heavy: { ...ani, login: 'imhotep', name: 'Imhotep', heaviest: pr(1340, 220) },
  devoured: { ...ani, login: 'khufu', name: 'Khufu', heaviest: pr(1_204_551, 998_221) },
  /** A new account with nothing to weigh. */
  empty: { ...ani, login: 'newcomer', name: null, joinedYear: 2026, pullRequestCount: 0, sampled: 0, heaviest: null },
  /** The longest login GitHub allows, a hostile display name and a very long repository name. */
  long: {
    ...ani,
    login: 'a-very-long-github-username-of-39-chars',
    name: 'Amenhotep Neferkheperure-Waenre, Son of Ra & <Lord> of "Two Lands"',
    heaviest: {
      ...pr(88_001, 12),
      repo: 'an-organisation-with-a-long-name/and-a-repository-with-an-even-longer-name',
      number: 123_456,
    },
  },
} satisfies Record<string, Chronicle>;

/** The date the samples are drawn on, so their Roman numerals never change. */
export const SAMPLE_DATE = new Date('2026-12-15T00:00:00Z');
