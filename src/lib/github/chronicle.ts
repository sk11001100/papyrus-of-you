import { isValidLogin } from './login';
import { ChronicleError, type Chronicle, type WeighedPullRequest } from './types';

const API = 'https://api.github.com';

/** How many pull requests the REST fallback opens one by one to read their size. */
const REST_SAMPLE = 6;

export interface ChronicleOptions {
  /** A GitHub token. With one, a single GraphQL request is enough. Without one, the public REST API is used. */
  token?: string;
  /** Replaceable for tests. */
  fetch?: typeof fetch;
}

/**
 * Reads the public record of one GitHub account.
 *
 * @throws {ChronicleError} when the login is malformed, the account doesn't exist,
 * GitHub's rate limit is spent, or GitHub answers with something unexpected.
 */
export async function fetchChronicle(login: string, options: ChronicleOptions = {}): Promise<Chronicle> {
  if (!isValidLogin(login)) {
    throw new ChronicleError('invalid_login', `"${login}" is not a GitHub username.`);
  }
  const request = options.fetch ?? fetch;
  return options.token
    ? fetchWithGraphQL(login, options.token, request)
    : fetchWithRest(login, request);
}

/** Picks the pull request with the most changed lines. Earlier entries win ties. */
export function heaviestOf(pullRequests: readonly WeighedPullRequest[]): WeighedPullRequest | null {
  let heaviest: WeighedPullRequest | null = null;
  for (const pr of pullRequests) {
    if (!heaviest || pr.additions + pr.deletions > heaviest.additions + heaviest.deletions) {
      heaviest = pr;
    }
  }
  return heaviest;
}

function headers(token?: string): HeadersInit {
  return {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'papyrus-of-you',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function isRateLimited(response: Response): boolean {
  if (response.status === 429) return true;
  return response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0';
}

async function readJson<T>(response: Response): Promise<T> {
  try {
    return (await response.json()) as T;
  } catch {
    throw new ChronicleError('upstream', 'GitHub sent a reply that could not be read.');
  }
}

// ---------------------------------------------------------------------------
// GraphQL: one request, up to 100 pull requests
// ---------------------------------------------------------------------------

const QUERY = /* GraphQL */ `
  query Chronicle($login: String!) {
    user(login: $login) {
      login
      name
      createdAt
      followers {
        totalCount
      }
      repositories(ownerAffiliations: OWNER, privacy: PUBLIC) {
        totalCount
      }
      pullRequests(first: 100, orderBy: { field: CREATED_AT, direction: DESC }) {
        totalCount
        nodes {
          number
          additions
          deletions
          merged
          createdAt
          repository {
            nameWithOwner
            isPrivate
          }
        }
      }
    }
  }
`;

interface GraphQLReply {
  data?: {
    user: {
      login: string;
      name: string | null;
      createdAt: string;
      followers: { totalCount: number };
      repositories: { totalCount: number };
      pullRequests: {
        totalCount: number;
        nodes: Array<{
          number: number;
          additions: number;
          deletions: number;
          merged: boolean;
          createdAt: string;
          repository: { nameWithOwner: string; isPrivate: boolean };
        } | null>;
      };
    } | null;
  };
  errors?: Array<{ type?: string; message: string }>;
}

async function fetchWithGraphQL(login: string, token: string, request: typeof fetch): Promise<Chronicle> {
  const response = await request(`${API}/graphql`, {
    method: 'POST',
    headers: { ...headers(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: QUERY, variables: { login } }),
  });

  if (isRateLimited(response)) {
    throw new ChronicleError('rate_limited', 'GitHub is not taking more questions right now.');
  }
  if (!response.ok) {
    throw new ChronicleError('upstream', `GitHub answered with status ${response.status}.`);
  }

  const reply = await readJson<GraphQLReply>(response);
  if (reply.errors?.some((error) => error.type === 'RATE_LIMITED')) {
    throw new ChronicleError('rate_limited', 'GitHub is not taking more questions right now.');
  }

  const user = reply.data?.user;
  if (!user) {
    // Organisations also land here: `user(login:)` is null for them.
    if (!reply.errors || reply.errors.some((error) => error.type === 'NOT_FOUND')) {
      throw new ChronicleError('not_found', `No GitHub user is called "${login}".`);
    }
    throw new ChronicleError('upstream', reply.errors[0]?.message ?? 'GitHub sent an empty reply.');
  }

  // A token can see its owner's private work. The scroll shows public work only.
  const pullRequests: WeighedPullRequest[] = [];
  for (const node of user.pullRequests.nodes) {
    if (!node || node.repository.isPrivate) continue;
    pullRequests.push({
      number: node.number,
      repo: node.repository.nameWithOwner,
      additions: node.additions,
      deletions: node.deletions,
      merged: node.merged,
      createdAt: node.createdAt,
    });
  }

  return {
    login: user.login,
    name: user.name,
    joinedYear: new Date(user.createdAt).getUTCFullYear(),
    publicRepos: user.repositories.totalCount,
    followers: user.followers.totalCount,
    pullRequestCount: user.pullRequests.totalCount,
    sampled: pullRequests.length,
    heaviest: heaviestOf(pullRequests),
  };
}

// ---------------------------------------------------------------------------
// REST: no token needed, but slower and it reads fewer pull requests
// ---------------------------------------------------------------------------

interface RestUser {
  login: string;
  name: string | null;
  type: string;
  created_at: string;
  public_repos: number;
  followers: number;
}

interface RestSearch {
  total_count: number;
  items: Array<{ number: number; pull_request?: { url: string } }>;
}

interface RestPullRequest {
  number: number;
  additions: number;
  deletions: number;
  merged: boolean;
  created_at: string;
  base: { repo: { full_name: string } };
}

async function fetchWithRest(login: string, request: typeof fetch): Promise<Chronicle> {
  const userResponse = await request(`${API}/users/${login}`, { headers: headers() });
  if (userResponse.status === 404) {
    throw new ChronicleError('not_found', `No GitHub user is called "${login}".`);
  }
  if (isRateLimited(userResponse)) {
    throw new ChronicleError('rate_limited', 'GitHub is not taking more questions right now.');
  }
  if (!userResponse.ok) {
    throw new ChronicleError('upstream', `GitHub answered with status ${userResponse.status}.`);
  }
  const user = await readJson<RestUser>(userResponse);
  if (user.type !== 'User') {
    throw new ChronicleError('not_found', `"${login}" is not a person's account.`);
  }

  const chronicle: Chronicle = {
    login: user.login,
    name: user.name,
    joinedYear: new Date(user.created_at).getUTCFullYear(),
    publicRepos: user.public_repos,
    followers: user.followers,
    pullRequestCount: 0,
    sampled: 0,
    heaviest: null,
  };

  // From here on a failure costs detail, not the scroll: the search API has a much
  // lower rate limit than the rest, and the profile alone is still worth showing.
  const query = encodeURIComponent(`type:pr author:${user.login} is:public`);
  const searchResponse = await request(
    `${API}/search/issues?q=${query}&sort=created&order=desc&per_page=${REST_SAMPLE}`,
    { headers: headers() },
  );
  if (!searchResponse.ok) return chronicle;
  const search = await readJson<RestSearch>(searchResponse);
  chronicle.pullRequestCount = search.total_count;

  const details = await Promise.allSettled(
    search.items
      .filter((item) => item.pull_request)
      .slice(0, REST_SAMPLE)
      .map(async (item): Promise<WeighedPullRequest> => {
        const response = await request(item.pull_request!.url, { headers: headers() });
        if (!response.ok) throw new Error(`status ${response.status}`);
        const pr = await readJson<RestPullRequest>(response);
        return {
          number: pr.number,
          repo: pr.base.repo.full_name,
          additions: pr.additions,
          deletions: pr.deletions,
          merged: pr.merged,
          createdAt: pr.created_at,
        };
      }),
  );
  const pullRequests = details.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
  chronicle.sampled = pullRequests.length;
  chronicle.heaviest = heaviestOf(pullRequests);
  return chronicle;
}
