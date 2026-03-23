import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, DM_Sans } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const cormorantGaramond = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-dm-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Tomorokoshi — A mirror that learns you',
    template: '%s · Tomorokoshi',
  },
  description:
    'A space to write, reflect, and know yourself more deeply. Tomorokoshi is an intelligent journaling and psychological self-discovery app.',
  keywords: ['journaling', 'self-discovery', 'psychology', 'mindfulness', 'digital twin', 'reflection'],
  authors: [{ name: 'Tomorokoshi' }],
  creator: 'Tomorokoshi',
  metadataBase: new URL('https://tomorokoshi.app'),
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://tomorokoshi.app',
    title: 'Tomorokoshi — A mirror that learns you',
    description: 'Write. Reflect. Know yourself.',
    siteName: 'Tomorokoshi',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: '#0D1F1F',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorantGaramond.variable} ${dmSans.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased bg-background text-text-primary min-h-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
