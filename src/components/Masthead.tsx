import Link from 'next/link';
import { REPO_URL, SITE_NAME } from '@/lib/site';

export function Masthead() {
  return (
    <header className="masthead">
      <Link href="/">{SITE_NAME.toUpperCase()}</Link>
      <a href={REPO_URL}>SOURCE</a>
    </header>
  );
}

export function Colophon() {
  return (
    <footer className="colophon">
      <p>Drawn after the Papyrus of Ani, Book of the Dead, c. 1250 BC.</p>
      <p>Reads public GitHub data only. Not affiliated with GitHub.</p>
      <p>
        Made by one person. <a href={REPO_URL}>A star on GitHub</a> helps other people find it.
      </p>
    </footer>
  );
}

export function Ornament() {
  return (
    <div className="ornament" aria-hidden="true">
      <span />
    </div>
  );
}
