import { CARD_CONTENT_TYPE, jpegFrom } from '@/lib/card-image';
import { cacheControlFor } from '@/lib/scribe';
import { scribe } from '@/lib/the-scribe';

/**
 * `GET /api/card/{login}`: the scroll of one GitHub account as a share card,
 * the still picture a chat or a social network shows next to a link.
 *
 * Like the scroll itself, the answer is always a picture with status 200.
 * A link to a missing account then previews as "This scroll is lost" instead
 * of as nothing. What really happened is in `X-Papyrus-Outcome`.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ login: string }> }) {
  const { login } = await params;
  const served = await scribe.scrollFor(login);

  return new Response(await jpegFrom(served.card), {
    headers: {
      'Content-Type': CARD_CONTENT_TYPE,
      'Cache-Control': cacheControlFor(served.outcome),
      'X-Papyrus-Outcome': served.outcome,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
