import type { Metadata } from 'next';
import { CARD } from './papyrus/layout';
import { normalizeLogin } from './scribe';

export const SITE_NAME = 'The Papyrus of You';
export const SITE_DESCRIPTION =
  'Type a GitHub username. Its heaviest pull request is weighed against a feather, and a scribe draws the verdict as an ancient Egyptian scroll.';
export const REPO_URL = 'https://github.com/sk11001100/papyrus-of-you';

/**
 * Where this site is reachable from outside, without a trailing slash.
 * `SITE_URL` wins when it is set; otherwise the request's own headers say.
 */
export function originFrom(headers: Headers, configured = process.env.SITE_URL): string {
  if (configured) return configured.replace(/\/+$/, '');
  const host = headers.get('x-forwarded-host') ?? headers.get('host') ?? 'localhost:3000';
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
  const protocol = headers.get('x-forwarded-proto')?.split(',')[0]?.trim() || (local ? 'http' : 'https');
  return `${protocol}://${host}`;
}

/**
 * People paste all sorts of things into a username field: `@ani`, a profile
 * link, a name with spaces around it. This finds the login in it.
 */
export function loginFromInput(input: string): string {
  const trimmed = input.trim();
  const fromLink = trimmed.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#\s]+)/i)?.[1];
  return normalizeLogin((fromLink ?? trimmed).replace(/^@/, ''));
}

export interface EmbedSnippets {
  markdown: string;
  html: string;
}

/** The lines to paste into a profile README. The picture links back to its page. */
export function embedSnippets(origin: string, login: string, alt: string): EmbedSnippets {
  const image = `${origin}/api/papyrus/${login}`;
  const page = `${origin}/u/${login}`;
  // Markdown alt text ends at the first "]", and a backslash would escape the next character.
  const markdownAlt = alt.replace(/[\[\]\\]/g, '');
  const htmlAlt = alt.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return {
    markdown: `[![${markdownAlt}](${image})](${page})`,
    html: `<a href="${page}"><img src="${image}" width="100%" alt="${htmlAlt}"></a>`,
  };
}

export interface SharedPage {
  /** Where the page lives, from the root of the site: `/` or `/u/ani`. */
  path: string;
  title: string;
  description: string;
  /** Where its share card lives, from the root of the site. */
  card: string;
  /** What the card shows, for people who can't see it. */
  alt: string;
}

/**
 * What a chat or a social network needs to show a link as a large picture
 * with a title under it. They fetch the picture themselves, from outside, so
 * its address has to be a complete one.
 */
export function shareMetadata(origin: string, page: SharedPage): Pick<Metadata, 'openGraph' | 'twitter'> {
  const image = { url: `${origin}${page.card}`, width: CARD.width, height: CARD.height, alt: page.alt };
  return {
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      url: `${origin}${page.path}`,
      title: page.title,
      description: page.description,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title: page.title,
      description: page.description,
      images: [image],
    },
  };
}

export interface ShareLinks {
  /** The address of the account's page, to copy. */
  page: string;
  /** Opens a new post on X with a line of text and the page's address filled in. */
  x: string;
}

/** Where the "pass it on" links of an account's page lead. */
export function shareLinks(origin: string, login: string): ShareLinks {
  const page = `${origin}/u/${login}`;
  const post = new URLSearchParams({
    text: 'My heaviest pull request was weighed against a feather. Here is the verdict:',
    url: page,
  });
  return { page, x: `https://x.com/intent/post?${post}` };
}
