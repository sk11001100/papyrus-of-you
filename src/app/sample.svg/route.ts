import { SAMPLE_DATE, SAMPLES } from '@/lib/papyrus/samples';
import { renderScroll } from '@/lib/papyrus/scroll';

// Drawn once, at build time: the sample never changes and needs nothing from GitHub.
export const dynamic = 'force-static';

/** `GET /sample.svg`: the scroll of the made-up account the home page shows. */
export function GET() {
  const { svg } = renderScroll(SAMPLES.grave, { now: SAMPLE_DATE });
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
