import { describe, expect, it } from 'vitest';
import { embedSnippets, loginFromInput, originFrom, shareLinks, shareMetadata } from './site';

describe('originFrom', () => {
  const headers = (init: Record<string, string>) => new Headers(init);

  it('prefers the configured address and drops a trailing slash', () => {
    expect(originFrom(headers({ host: 'internal:3000' }), 'https://papyrus.example/')).toBe('https://papyrus.example');
  });

  it('uses plain http for a local address', () => {
    expect(originFrom(headers({ host: 'localhost:3000' }), '')).toBe('http://localhost:3000');
    expect(originFrom(headers({ host: '127.0.0.1:8080' }), '')).toBe('http://127.0.0.1:8080');
  });

  it('trusts the proxy in front of it for host and protocol', () => {
    const behindProxy = headers({ host: 'internal:3000', 'x-forwarded-host': 'papyrus.example', 'x-forwarded-proto': 'https,http' });
    expect(originFrom(behindProxy, '')).toBe('https://papyrus.example');
  });

  it('assumes https for a public host that names no protocol', () => {
    expect(originFrom(headers({ host: 'papyrus.example' }), '')).toBe('https://papyrus.example');
  });
});

describe('loginFromInput', () => {
  it.each([
    ['ani', 'ani'],
    ['  ani  ', 'ani'],
    ['@ani', 'ani'],
    ['https://github.com/ani', 'ani'],
    ['http://www.github.com/ani/', 'ani'],
    ['github.com/Ani?tab=repositories', 'Ani'],
    ['github.com/ani/scroll', 'ani'],
    ['ani.svg', 'ani'],
    ['', ''],
  ])('reads %j as %j', (input, login) => {
    expect(loginFromInput(input)).toBe(login);
  });

  it('leaves a name it cannot make sense of for the validator to refuse', () => {
    expect(loginFromInput('not a name')).toBe('not a name');
  });
});

describe('embedSnippets', () => {
  const snippets = embedSnippets('https://papyrus.example', 'ani', 'Thoth writes: "LGTM" [sic] & <more>');

  it('links the picture to its page', () => {
    expect(snippets.markdown).toMatch(/^\[!\[.*\]\(https:\/\/papyrus\.example\/api\/papyrus\/ani\)\]\(https:\/\/papyrus\.example\/u\/ani\)$/);
    expect(snippets.html).toContain('<a href="https://papyrus.example/u/ani">');
    expect(snippets.html).toContain('src="https://papyrus.example/api/papyrus/ani"');
  });

  it('keeps the alt text from breaking out of Markdown', () => {
    expect(snippets.markdown).toContain('![Thoth writes: "LGTM" sic & <more>]');
  });

  it('keeps the alt text from breaking out of the HTML attribute', () => {
    expect(snippets.html).toContain('alt="Thoth writes: &quot;LGTM&quot; [sic] &amp; &lt;more&gt;"');
  });
});

describe('shareMetadata', () => {
  const shared = shareMetadata('https://papyrus.example', {
    path: '/u/ani',
    title: 'The Papyrus of ani',
    description: 'Weighed against a feather.',
    card: '/api/card/ani',
    alt: 'Anubis kneels at the scales.',
  });
  const image = {
    url: 'https://papyrus.example/api/card/ani',
    width: 1200,
    height: 630,
    alt: 'Anubis kneels at the scales.',
  };

  it('gives the picture a complete address, its size and its description', () => {
    expect(shared.openGraph).toMatchObject({ url: 'https://papyrus.example/u/ani', images: [image] });
    expect(shared.twitter).toMatchObject({ images: [image] });
  });

  it('asks for the large picture, with the same title and text everywhere', () => {
    expect(shared.twitter).toMatchObject({ card: 'summary_large_image', title: 'The Papyrus of ani' });
    expect(shared.openGraph).toMatchObject({ title: 'The Papyrus of ani', description: 'Weighed against a feather.' });
  });
});

describe('shareLinks', () => {
  const links = shareLinks('https://papyrus.example', 'ani');

  it('gives the address of the page', () => {
    expect(links.page).toBe('https://papyrus.example/u/ani');
  });

  it('opens a post on X with the address and a line of text, both encoded', () => {
    const link = new URL(links.x);
    expect(link.origin + link.pathname).toBe('https://x.com/intent/post');
    expect(link.searchParams.get('url')).toBe('https://papyrus.example/u/ani');
    expect(link.searchParams.get('text')).toMatch(/weighed against a feather/);
    expect(links.x).not.toContain(' ');
  });
});
