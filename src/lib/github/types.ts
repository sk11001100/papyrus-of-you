/** One pull request, reduced to what the scales need. */
export interface WeighedPullRequest {
  number: number;
  /** `owner/name` */
  repo: string;
  additions: number;
  deletions: number;
  merged: boolean;
  createdAt: string;
}

/** Everything the scroll knows about one GitHub account. All of it is public data. */
export interface Chronicle {
  /** The login with GitHub's own capitalisation. */
  login: string;
  name: string | null;
  joinedYear: number;
  publicRepos: number;
  followers: number;
  /** How many public pull requests the account has opened in total. */
  pullRequestCount: number;
  /** How many of them were inspected to find the heaviest one. */
  sampled: number;
  /** The inspected pull request with the most changed lines, if there is any. */
  heaviest: WeighedPullRequest | null;
}

export type ChronicleErrorCode = 'invalid_login' | 'not_found' | 'rate_limited' | 'upstream';

export class ChronicleError extends Error {
  readonly code: ChronicleErrorCode;

  constructor(code: ChronicleErrorCode, message: string) {
    super(message);
    this.name = 'ChronicleError';
    this.code = code;
  }
}
