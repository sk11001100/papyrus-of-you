import { createTtlCache, type TtlCache } from './cache';
import { ChronicleError, fetchChronicle, isValidLogin, type Chronicle, type ChronicleErrorCode } from './github';
import { renderLostScroll } from './papyrus/lost';
import { renderScroll } from './papyrus/scroll';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** A scroll is redrawn at most this often, however many people look at it. */
const DRAWN_TTL = 6 * HOUR;
/** A missing account may be created a minute later, so its absence is remembered only briefly. */
const NOT_FOUND_TTL = 10 * MINUTE;

export type Outcome = 'drawn' | ChronicleErrorCode;

export interface ServedScroll {
  svg: string;
  /** The still share card of the same scroll, as an SVG that is yet to be made a PNG. */
  card: string;
  alt: string;
  outcome: Outcome;
  /** The login as GitHub spells it, when the account was found; otherwise as it was asked for. */
  login: string;
}

export interface ScribeOptions {
  /** A GitHub token. Optional, but without one GitHub answers only 60 requests an hour. */
  token?: string;
  fetch?: typeof fetch;
  now?: () => Date;
  cache?: TtlCache<ServedScroll>;
}

export interface Scribe {
  /** Never rejects: when the scroll can't be drawn, a scroll that says why is returned instead. */
  scrollFor(requested: string): Promise<ServedScroll>;
}

/** `Ani.svg` and `ani` are the same request. */
export function normalizeLogin(requested: string): string {
  return requested.trim().replace(/\.svg$/i, '');
}

/**
 * The scribe turns a requested name into a scroll: it checks the name, asks
 * GitHub once for however many people are waiting, remembers the answer, and
 * draws a notice instead when something goes wrong.
 */
export function createScribe(options: ScribeOptions = {}): Scribe {
  const now = options.now ?? (() => new Date());
  const cache = options.cache ?? createTtlCache<ServedScroll>({ ttlMs: DRAWN_TTL, maxEntries: 500 });
  const inFlight = new Map<string, Promise<ServedScroll>>();

  const lost = (code: ChronicleErrorCode, login: string): ServedScroll => ({
    ...renderLostScroll(code, login),
    outcome: code,
    login,
  });

  async function draw(login: string, key: string): Promise<ServedScroll> {
    let chronicle: Chronicle;
    try {
      chronicle = await fetchChronicle(login, { token: options.token, fetch: options.fetch });
    } catch (error) {
      const code = error instanceof ChronicleError ? error.code : 'upstream';
      const notice = lost(code, login);
      // Trouble on GitHub's side passes. Only a definite "no such user" is worth remembering.
      if (code === 'not_found') cache.set(key, notice, NOT_FOUND_TTL);
      return notice;
    }
    const scroll = renderScroll(chronicle, { now: now() });
    const served: ServedScroll = {
      svg: scroll.svg,
      card: scroll.card,
      alt: scroll.alt,
      outcome: 'drawn',
      login: chronicle.login,
    };
    cache.set(key, served);
    return served;
  }

  return {
    async scrollFor(requested) {
      const login = normalizeLogin(requested);
      if (!isValidLogin(login)) return lost('invalid_login', login);

      const key = login.toLowerCase();
      const cached = cache.get(key);
      if (cached) return cached;

      const waiting = inFlight.get(key);
      if (waiting) return waiting;

      const drawing = draw(login, key).finally(() => inFlight.delete(key));
      inFlight.set(key, drawing);
      return drawing;
    },
  };
}

/** How long browsers and CDNs may keep a response, by outcome. */
export function cacheControlFor(outcome: Outcome): string {
  switch (outcome) {
    case 'drawn':
      return 'public, max-age=1800, s-maxage=21600, stale-while-revalidate=86400';
    case 'not_found':
    case 'invalid_login':
      return 'public, max-age=300, s-maxage=600';
    default:
      return 'no-store';
  }
}
