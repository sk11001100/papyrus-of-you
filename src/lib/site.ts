import { normalizeLogin } from './scribe';

export const SITE_NAME = 'The Papyrus of You';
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
