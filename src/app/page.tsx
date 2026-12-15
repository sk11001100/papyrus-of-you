import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Colophon, Masthead, Ornament } from '@/components/Masthead';
import { Snippet } from '@/components/Snippet';
import { SummonForm } from '@/components/SummonForm';
import { VERDICT_BANDS, type Verdict } from '@/lib/judgement';
import { SAMPLE_DATE, SAMPLES } from '@/lib/papyrus/samples';
import { renderScroll } from '@/lib/papyrus/scroll';
import { embedSnippets, originFrom, shareMetadata, SITE_DESCRIPTION, SITE_NAME } from '@/lib/site';

const NUMBER = new Intl.NumberFormat('en-US');

const VERDICT_COPY: Record<Exclude<Verdict, 'empty'>, { name: string; outcome: string }> = {
  light: { name: 'Lighter than the feather', outcome: 'The pan rises. Approved.' },
  balanced: { name: 'True of voice', outcome: 'The beam stays level. Approved.' },
  heavy: { name: 'Heavy', outcome: 'The pan sinks a little. Approved, with comments.' },
  grave: { name: 'Grave', outcome: 'The pan sinks. Changes requested.' },
  devoured: { name: 'Devoured', outcome: 'The pan hits the floor. Ammit wakes.' },
};

const verdicts = [
  ...VERDICT_BANDS.map((band) => ({
    weight: `up to ${NUMBER.format(band.upTo)} lines`,
    ...VERDICT_COPY[band.verdict as Exclude<Verdict, 'empty'>],
  })),
  { weight: 'anything more', ...VERDICT_COPY.devoured },
];

export async function generateMetadata(): Promise<Metadata> {
  return shareMetadata(originFrom(await headers()), {
    path: '/',
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    card: '/card.jpg',
    alt: 'An ancient Egyptian scroll on which a pull request is weighed against a feather.',
  });
}

export default async function HomePage() {
  const sample = renderScroll(SAMPLES.grave, { now: SAMPLE_DATE });
  const snippets = embedSnippets(originFrom(await headers()), 'your-username', 'The weighing of the pull request.');

  return (
    <div className="hall">
      <Masthead />
      <main>
        <div className="hero">
          <p className="eyebrow">A SCROLL FOR EVERY DEVELOPER</p>
          <h1>The Papyrus of You</h1>
          <p className="lead">
            Type a GitHub username. Its heaviest pull request is weighed against a feather, and a scribe draws the
            verdict.
          </p>
          <SummonForm />
          <p className="hint">Only public activity is read. Nothing is stored.</p>
        </div>

        <figure className="plate">
          {/* A plain <img>: the scroll is an animated SVG that carries its own fonts. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/sample.svg" width={1200} height={1000} alt={sample.alt} />
          <figcaption>The scroll of “ani”, a made-up account. Yours will have its own hieroglyphs, stains and verdict.</figcaption>
        </figure>

        <section aria-labelledby="judged">
          <Ornament />
          <h2 id="judged">How a pull request is judged</h2>
          <ul className="verdicts">
            {verdicts.map((verdict) => (
              <li key={verdict.name}>
                <span className="weight">{verdict.weight.toUpperCase()}</span>
                <strong>{verdict.name}</strong>
                <em>{verdict.outcome}</em>
              </li>
            ))}
          </ul>
          <p className="note">
            Weight is added plus deleted lines. The feather weighs 200: about what a reviewer can hold in their head.
            An account with no public pull requests has a light heart, and passes.
          </p>
        </section>

        <section aria-labelledby="hang">
          <Ornament />
          <h2 id="hang">Hang it in your profile README</h2>
          <p className="note" style={{ marginTop: 0 }}>
            One line. The scroll redraws itself as your pull requests change.
          </p>
          <Snippet title="MARKDOWN" text={snippets.markdown} />
        </section>
      </main>
      <Colophon />
    </div>
  );
}
