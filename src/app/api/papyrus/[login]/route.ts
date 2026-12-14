import { cacheControlFor, createScribe } from '@/lib/scribe';

// One scribe per server process, so its memory is shared between requests.
const scribe = createScribe({ token: process.env.GITHUB_TOKEN || undefined });

/**
 * `GET /api/papyrus/{login}`: the scroll of one GitHub account, as an SVG image.
 *
 * The answer is always an image with status 200, even when the account doesn't
 * exist or GitHub is unreachable. Image proxies, GitHub's among them, throw away
 * the body of anything that isn't a success, which would leave a broken image in
 * a README and no explanation. What really happened is in `X-Papyrus-Outcome`.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ login: string }> }) {
  const { login } = await params;
  const served = await scribe.scrollFor(login);

  return new Response(served.svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': cacheControlFor(served.outcome),
      'X-Papyrus-Outcome': served.outcome,
      // An SVG opened on its own is a document. This keeps it a picture: no
      // scripts, no requests, only the styles and fonts it carries.
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:",
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
