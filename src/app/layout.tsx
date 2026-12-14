import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'The Papyrus of You',
  description:
    'Type a GitHub username and get a personal scroll in the style of an ancient Egyptian papyrus, drawn from public activity.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
