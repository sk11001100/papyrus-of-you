import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { Colophon, Masthead, Ornament } from '@/components/Masthead';
import { Snippet } from '@/components/Snippet';
import { SummonForm } from '@/components/SummonForm';
import { normalizeLogin } from '@/lib/scribe';
import { CopyButton } from '@/components/CopyButton';
import { embedSnippets, originFrom, REPO_URL, shareLinks, shareMetadata } from '@/lib/site';
import { scribe } from '@/lib/the-scribe';

interface Props {
  params: Promise<{ login: string }>;
}

async function scrollFrom({ params }: Props) {
  const { login } = await params;
  const requested = normalizeLogin(decodeURIComponent(login));
  return { requested, served: await scribe.scrollFor(requested) };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { requested, served } = await scrollFrom(props);
  if (served.outcome !== 'drawn') {
    return { title: `No scroll for ${requested.slice(0, 39)}`, robots: { index: false } };
  }
  const title = `The Papyrus of ${served.login}`;
  return {
    title,
    description: served.alt,
    ...shareMetadata(originFrom(await headers()), {
      path: `/u/${served.login}`,
      title,
      description: `The heaviest pull request of ${served.login} was weighed against a feather. See the verdict, then unroll your own scroll.`,
      card: `/api/card/${served.login}`,
      // Shorter than the scroll's own description: some sites cut a card's at 420 characters.
      alt: `The top of the scroll of ${served.login}: the name, a row of hieroglyphs, and the scales with a pull request in one pan and a feather in the other.`,
    }),
  };
}

export default async function ScrollPage(props: Props) {
  const { requested, served } = await scrollFrom(props);
  const drawn = served.outcome === 'drawn';
  const login = drawn ? served.login : requested;
  const origin = originFrom(await headers());
  const snippets = embedSnippets(origin, login, served.alt);
  const share = shareLinks(origin, login);

  return (
    <div className="hall">
      <Masthead />
      <main>
        <div className="hero">
          <p className="eyebrow">{drawn ? 'THE PAPYRUS OF' : 'NO SCROLL FOR'}</p>
          <h1>{login.slice(0, 39) || 'nobody'}</h1>
        </div>

        <figure className="plate">
          {drawn ? (
            // A plain <img>: the scroll is an animated SVG that carries its own fonts.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/papyrus/${login}`} width={1200} height={1000} alt={served.alt} />
          ) : (
            // The notice is inlined, so a name that can't be put in a URL still gets its picture.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(served.svg)}`}
              width={1200}
              height={640}
              alt={served.alt}
            />
          )}
        </figure>

        {drawn ? (
          <>
            <div className="actions">
              <a href={`https://github.com/${login}`}>{`github.com/${login}`}</a>
              <a href={`/api/papyrus/${login}`}>Open the image</a>
            </div>

            <section aria-labelledby="hang">
              <Ornament />
              <h2 id="hang">Hang it in your profile README</h2>
              <p className="note" style={{ marginTop: 0 }}>
                Paste one of these. The description of the picture is included, for people who can’t see it.
              </p>
              <Snippet title="MARKDOWN" text={snippets.markdown} />
              <Snippet title="HTML, FULL WIDTH" text={snippets.html} />
            </section>

            <section aria-labelledby="pass">
              <Ornament />
              <h2 id="pass">Pass it on</h2>
              <p className="note" style={{ marginTop: 0 }}>
                A link to this page shows the scroll wherever you paste it. If it made you smile, a star helps other
                people find theirs.
              </p>
              <div className="pills">
                <a className="pill pill-lit" href={REPO_URL}>
                  <span aria-hidden="true">★ </span>Star on GitHub
                </a>
                <a className="pill" href={share.x}>
                  Post on X
                </a>
                <CopyButton text={share.page} label="Copy link" />
              </div>
            </section>
          </>
        ) : (
          <p className="note">
            <Link href="/">Back to the hall</Link>
          </p>
        )}

        <section aria-labelledby="another">
          <Ornament />
          <h2 id="another">Unroll another</h2>
          <SummonForm />
        </section>
      </main>
      <Colophon />
    </div>
  );
}
