import { describe, expect, it } from 'vitest';
import { createTtlCache } from './cache';
import { cacheControlFor, createScribe, normalizeLogin, type ServedScroll } from './scribe';

const USER = {
  login: 'Ani',
  name: 'Ani the Scribe',
  createdAt: '2017-03-04T10:00:00Z',
  followers: { totalCount: 12 },
  repositories: { totalCount: 7 },
  pullRequests: {
    totalCount: 1,
    nodes: [
      {
        number: 1503,
        additions: 4812,
        deletions: 12,
        merged: false,
        createdAt: '2026-03-01T00:00:00Z',
        repository: { nameWithOwner: 'thebes/temple', isPrivate: false },
      },
    ],
  },
};

/** A GitHub that answers every GraphQL request with `reply` and counts how often it was asked. */
function github(reply: () => Response | Promise<Response>) {
  let calls = 0;
  const impl = (async () => {
    calls++;
    return reply();
  }) as typeof fetch;
  return { impl, calls: () => calls };
}

const found = () => new Response(JSON.stringify({ data: { user: USER } }));
const missing = () => new Response(JSON.stringify({ data: { user: null }, errors: [{ type: 'NOT_FOUND', message: 'no' }] }));
const now = () => new Date('2026-12-15T00:00:00Z');

describe('normalizeLogin', () => {
  it('drops a .svg ending and surrounding spaces', () => {
    expect(normalizeLogin(' Ani.svg ')).toBe('Ani');
    expect(normalizeLogin('ani.SVG')).toBe('ani');
    expect(normalizeLogin('ani')).toBe('ani');
  });
});

describe('createScribe', () => {
  it('draws the scroll of an account that exists', async () => {
    const api = github(found);
    const scribe = createScribe({ token: 't', fetch: api.impl, now });
    const served = await scribe.scrollFor('ani');
    expect(served.outcome).toBe('drawn');
    expect(served.login).toBe('Ani');
    expect(served.svg).toContain('<title>The Papyrus of Ani</title>');
    expect(served.card).toContain('<title>The Papyrus of Ani</title>');
    expect(served.card).toContain('viewBox="0 0 1200 630"');
    expect(served.alt).toContain('pull request #1503');
  });

  it('asks GitHub once, then answers from memory, whatever the capitalisation', async () => {
    const api = github(found);
    const scribe = createScribe({ token: 't', fetch: api.impl, now });
    const first = await scribe.scrollFor('ani');
    const second = await scribe.scrollFor('ANI.svg');
    expect(api.calls()).toBe(1);
    expect(second).toBe(first);
  });

  it('asks GitHub once when many people ask for the same scroll at the same moment', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const api = github(async () => {
      await gate;
      return found();
    });
    const scribe = createScribe({ token: 't', fetch: api.impl, now });
    const all = Promise.all([scribe.scrollFor('ani'), scribe.scrollFor('Ani'), scribe.scrollFor('ani.svg')]);
    release();
    const served = await all;
    expect(api.calls()).toBe(1);
    expect(new Set(served).size).toBe(1);
  });

  it('refuses a malformed name without asking GitHub', async () => {
    const api = github(found);
    const scribe = createScribe({ token: 't', fetch: api.impl, now });
    const served = await scribe.scrollFor('../../etc/passwd');
    expect(served.outcome).toBe('invalid_login');
    expect(served.svg).toContain('THIS NAME CANNOT BE WRITTEN.');
    expect(served.card).toContain('THIS NAME CANNOT BE WRITTEN.');
    expect(api.calls()).toBe(0);
  });

  it('remembers that an account is missing, but only for a short while', async () => {
    let time = 0;
    const api = github(missing);
    const cache = createTtlCache<ServedScroll>({ ttlMs: 6 * 3_600_000, maxEntries: 10, now: () => time });
    const scribe = createScribe({ token: 't', fetch: api.impl, now, cache });

    expect((await scribe.scrollFor('nobody')).outcome).toBe('not_found');
    await scribe.scrollFor('nobody');
    expect(api.calls()).toBe(1);

    time += 11 * 60_000;
    await scribe.scrollFor('nobody');
    expect(api.calls()).toBe(2);
  });

  it('does not remember trouble on the way to GitHub', async () => {
    const api = github(() => new Response('bad gateway', { status: 502 }));
    const scribe = createScribe({ token: 't', fetch: api.impl, now });
    expect((await scribe.scrollFor('ani')).outcome).toBe('upstream');
    expect((await scribe.scrollFor('ani')).outcome).toBe('upstream');
    expect(api.calls()).toBe(2);
  });

  it('draws a notice instead of failing when the network itself breaks', async () => {
    const api = github(() => {
      throw new TypeError('fetch failed');
    });
    const scribe = createScribe({ token: 't', fetch: api.impl, now });
    const served = await scribe.scrollFor('ani');
    expect(served.outcome).toBe('upstream');
    expect(served.svg).toContain('THE ROAD TO GITHUB IS CLOSED.');
  });

  it('says so when GitHub stops answering', async () => {
    const api = github(() => new Response('{}', { status: 403, headers: { 'x-ratelimit-remaining': '0' } }));
    const scribe = createScribe({ token: 't', fetch: api.impl, now });
    expect((await scribe.scrollFor('ani')).outcome).toBe('rate_limited');
  });
});

describe('cacheControlFor', () => {
  it('lets a drawn scroll be kept for hours and served stale while it is redrawn', () => {
    expect(cacheControlFor('drawn')).toBe('public, max-age=1800, s-maxage=21600, stale-while-revalidate=86400');
  });

  it('keeps a definite "no" for minutes', () => {
    expect(cacheControlFor('not_found')).toBe('public, max-age=300, s-maxage=600');
    expect(cacheControlFor('invalid_login')).toBe('public, max-age=300, s-maxage=600');
  });

  it('never lets passing trouble be cached', () => {
    expect(cacheControlFor('rate_limited')).toBe('no-store');
    expect(cacheControlFor('upstream')).toBe('no-store');
  });
});
