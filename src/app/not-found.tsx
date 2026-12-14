import type { Metadata } from 'next';
import Link from 'next/link';
import { Colophon, Masthead, Ornament } from '@/components/Masthead';
import { SummonForm } from '@/components/SummonForm';

export const metadata: Metadata = {
  title: 'This page is lost',
};

export default function NotFound() {
  return (
    <div className="hall">
      <Masthead />
      <main>
        <div className="hero">
          <p className="eyebrow">ERROR CDIV</p>
          <h1>This page is lost</h1>
          <p className="lead">The scribes searched every shelf. Nothing is filed under this address.</p>
          <p className="hint">
            <Link href="/">Back to the hall</Link>
          </p>
        </div>

        <section aria-labelledby="another" style={{ marginTop: '1rem' }}>
          <Ornament />
          <h2 id="another">Unroll a scroll instead</h2>
          <SummonForm />
        </section>
      </main>
      <Colophon />
    </div>
  );
}
