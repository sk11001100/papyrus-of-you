import { CARD_CONTENT_TYPE, jpegFrom } from '@/lib/card-image';
import { SAMPLE_DATE, SAMPLES } from '@/lib/papyrus/samples';
import { renderScroll } from '@/lib/papyrus/scroll';

// Drawn once, at build time: the sample never changes and needs nothing from GitHub.
export const dynamic = 'force-static';

/** `GET /card.jpg`: the share card of the site itself, which is the sample scroll's. */
export async function GET() {
  const { card } = renderScroll(SAMPLES.grave, { now: SAMPLE_DATE });
  return new Response(await jpegFrom(card), {
    headers: {
      'Content-Type': CARD_CONTENT_TYPE,
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
