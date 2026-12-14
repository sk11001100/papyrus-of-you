import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource/im-fell-english/latin-400.css';
import '@fontsource/im-fell-english/latin-400-italic.css';
import '@fontsource/im-fell-english-sc/latin-400.css';
import '@fontsource/unifrakturmaguntia/latin-400.css';
import './globals.css';
import { SITE_NAME } from '@/lib/site';

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description:
    'Type a GitHub username. Its heaviest pull request is weighed against a feather, and a scribe draws the verdict as an ancient Egyptian scroll.',
};

export const viewport: Viewport = {
  themeColor: '#140d07',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
