import { describe, expect, it } from 'vitest';
import { fetchChronicle, heaviestOf } from './chronicle';
import { ChronicleError, type WeighedPullRequest } from './types';

type Route = (url: string, init?: RequestInit) => Response | undefined;

/** A fetch that answers from a list of routes and records what was asked. */
function fakeFetch(...routes: Route[]) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const impl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    for (const route of routes) {
      const response = route(url, init);
      if (response) return response;
    }
    return new Response('not mocked', { status: 500 });
  }) as typeof fetch;
  return { impl, calls };
}

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { status: 200, ...init });

const pr = (over: Partial<WeighedPullRequest>): WeighedPullRequest => ({
  number: 1,
  repo: 'ani/scroll',
  additions: 0,
  deletions: 0,
  merged: true,
  createdAt: '2026-01-01T00:00:00Z',
  ...over,
});

async function codeOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ChronicleError) return error.code;
    throw error;
  }
  throw new Error('expected a ChronicleError');
}

describe('heaviestOf', () => {
  it('returns null for an empty list', () => {
    expect(heaviestOf([])).toBeNull();
  });

  it('counts deleted lines as weight too', () => {
    const big = pr({ number: 2, additions: 10, deletions: 900 });
    expect(heaviestOf([pr({ number: 1, additions: 500 }), big])).toBe(big);
  });

  it('keeps the earlier one on a tie', () => {
    const first = pr({ number: 1, additions: 40 });
    expect(heaviestOf([first, pr({ number: 2, additions: 40 })])).toBe(first);
  });
});

describe('fetchChronicle', () => {
  it('refuses a malformed login without calling GitHub', async () => {
    const { impl, calls } = fakeFetch();
    expect(await codeOf(fetchChronicle('../admin', { fetch: impl }))).toBe('invalid_login');
    expect(calls).toHaveLength(0);
  });

  describe('with a token (GraphQL)', () => {
    const user = {
      login: 'Ani',
      name: 'Ani the Scribe',
      createdAt: '2019-03-04T10:00:00Z',
      followers: { totalCount: 12 },
      repositories: { totalCount: 7 },
      pullRequests: {
        totalCount: 3,
        nodes: [
          { number: 5, additions: 30, deletions: 2, merged: true, createdAt: '2026-05-01T00:00:00Z', repository: { nameWithOwner: 'ani/scroll', isPrivate: false } },
          { number: 9, additions: 99999, deletions: 0, merged: false, createdAt: '2026-04-01T00:00:00Z', repository: { nameWithOwner: 'ani/secret', isPrivate: true } },
          { number: 1503, additions: 4812, deletions: 12, merged: false, createdAt: '2026-03-01T00:00:00Z', repository: { nameWithOwner: 'thebes/temple', isPrivate: false } },
          null,
        ],
      },
    };

    it('builds the chronicle from one request', async () => {
      const { impl, calls } = fakeFetch(() => json({ data: { user } }));
      const chronicle = await fetchChronicle('ani', { token: 't0ken', fetch: impl });

      expect(calls).toHaveLength(1);
      expect(calls[0]!.url).toBe('https://api.github.com/graphql');
      expect(new Headers(calls[0]!.init?.headers).get('authorization')).toBe('Bearer t0ken');
      expect(JSON.parse(String(calls[0]!.init?.body)).variables).toEqual({ login: 'ani' });
      expect(chronicle).toEqual({
        login: 'Ani',
        name: 'Ani the Scribe',
        joinedYear: 2019,
        publicRepos: 7,
        followers: 12,
        pullRequestCount: 3,
        sampled: 2,
        heaviest: {
          number: 1503,
          repo: 'thebes/temple',
          additions: 4812,
          deletions: 12,
          merged: false,
          createdAt: '2026-03-01T00:00:00Z',
        },
      });
    });

    it('never weighs a pull request from a private repository', async () => {
      const { impl } = fakeFetch(() => json({ data: { user } }));
      const chronicle = await fetchChronicle('ani', { token: 't0ken', fetch: impl });
      expect(chronicle.heaviest?.repo).not.toBe('ani/secret');
    });

    it('reports a missing user', async () => {
      const { impl } = fakeFetch(() =>
        json({ data: { user: null }, errors: [{ type: 'NOT_FOUND', message: 'Could not resolve to a User' }] }),
      );
      expect(await codeOf(fetchChronicle('nobody', { token: 't', fetch: impl }))).toBe('not_found');
    });

    it('reports a spent rate limit, by status or by error type', async () => {
      const byStatus = fakeFetch(() => json({}, { status: 403, headers: { 'x-ratelimit-remaining': '0' } }));
      expect(await codeOf(fetchChronicle('ani', { token: 't', fetch: byStatus.impl }))).toBe('rate_limited');

      const byType = fakeFetch(() => json({ errors: [{ type: 'RATE_LIMITED', message: 'slow down' }] }));
      expect(await codeOf(fetchChronicle('ani', { token: 't', fetch: byType.impl }))).toBe('rate_limited');
    });

    it('reports other failures as upstream trouble', async () => {
      const down = fakeFetch(() => new Response('bad gateway', { status: 502 }));
      expect(await codeOf(fetchChronicle('ani', { token: 't', fetch: down.impl }))).toBe('upstream');

      const garbage = fakeFetch(() => new Response('<html>', { status: 200 }));
      expect(await codeOf(fetchChronicle('ani', { token: 't', fetch: garbage.impl }))).toBe('upstream');
    });
  });

  describe('without a token (REST)', () => {
    const user: Route = (url) =>
      url.endsWith('/users/ani')
        ? json({ login: 'Ani', name: null, type: 'User', created_at: '2021-06-01T00:00:00Z', public_repos: 4, followers: 2 })
        : undefined;

    const search: Route = (url) =>
      url.includes('/search/issues')
        ? json({
            total_count: 41,
            items: [
              { number: 7, pull_request: { url: 'https://api.github.com/repos/ani/scroll/pulls/7' } },
              { number: 8, pull_request: { url: 'https://api.github.com/repos/thebes/temple/pulls/8' } },
            ],
          })
        : undefined;

    const pulls: Route = (url) => {
      if (url.endsWith('/repos/ani/scroll/pulls/7')) {
        return json({ number: 7, additions: 12, deletions: 3, merged: true, created_at: '2026-02-01T00:00:00Z', base: { repo: { full_name: 'ani/scroll' } } });
      }
      if (url.endsWith('/repos/thebes/temple/pulls/8')) {
        return json({ number: 8, additions: 700, deletions: 20, merged: false, created_at: '2026-01-01T00:00:00Z', base: { repo: { full_name: 'thebes/temple' } } });
      }
      return undefined;
    };

    it('reads the profile, searches for pull requests and opens each one', async () => {
      const { impl, calls } = fakeFetch(user, search, pulls);
      const chronicle = await fetchChronicle('ani', { fetch: impl });

      expect(calls.map((call) => new URL(call.url).pathname)).toEqual([
        '/users/ani',
        '/search/issues',
        '/repos/ani/scroll/pulls/7',
        '/repos/thebes/temple/pulls/8',
      ]);
      expect(new URL(calls[1]!.url).searchParams.get('q')).toBe('type:pr author:Ani is:public');
      expect(new Headers(calls[0]!.init?.headers).has('authorization')).toBe(false);
      expect(chronicle).toMatchObject({
        login: 'Ani',
        joinedYear: 2021,
        pullRequestCount: 41,
        sampled: 2,
        heaviest: { number: 8, repo: 'thebes/temple', additions: 700, deletions: 20 },
      });
    });

    it('still returns the profile when the search is refused', async () => {
      const refused: Route = (url) =>
        url.includes('/search/issues')
          ? json({}, { status: 403, headers: { 'x-ratelimit-remaining': '0' } })
          : undefined;
      const { impl } = fakeFetch(user, refused);
      const chronicle = await fetchChronicle('ani', { fetch: impl });
      expect(chronicle).toMatchObject({ login: 'Ani', pullRequestCount: 0, sampled: 0, heaviest: null });
    });

    it('skips a pull request that cannot be opened', async () => {
      const onlyOne: Route = (url) => (url.endsWith('/pulls/8') ? new Response('gone', { status: 404 }) : pulls(url));
      const { impl } = fakeFetch(user, search, onlyOne);
      const chronicle = await fetchChronicle('ani', { fetch: impl });
      expect(chronicle.sampled).toBe(1);
      expect(chronicle.heaviest?.number).toBe(7);
    });

    it('reports a missing user and a spent rate limit', async () => {
      const missing = fakeFetch(() => json({ message: 'Not Found' }, { status: 404 }));
      expect(await codeOf(fetchChronicle('nobody', { fetch: missing.impl }))).toBe('not_found');

      const limited = fakeFetch(() => json({}, { status: 429 }));
      expect(await codeOf(fetchChronicle('ani', { fetch: limited.impl }))).toBe('rate_limited');
    });

    it('does not draw a scroll for an organisation', async () => {
      const org = fakeFetch(() =>
        json({ login: 'thebes', name: 'Thebes', type: 'Organization', created_at: '2015-01-01T00:00:00Z', public_repos: 90, followers: 0 }),
      );
      expect(await codeOf(fetchChronicle('thebes', { fetch: org.impl }))).toBe('not_found');
    });
  });
});
