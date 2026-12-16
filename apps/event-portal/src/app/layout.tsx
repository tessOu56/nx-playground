import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { type ReactNode } from 'react';
import './globals.css';

import { PORTAL_BRAND, PORTAL_PUBLIC_ORIGIN } from '@/libs/seo/site-brand';

// Inter is a handful of latin files. Noto Sans/Serif TC via next/font/google
// expands to 200+ unicode-range woff2 fetches at build time; one failed
// fonts.gstatic.com request fails the whole Vercel compile.
const sans = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-sans',
});

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: {
      default: PORTAL_BRAND.titleZh,
      template: `%s | ${PORTAL_BRAND.short}`,
    },
    description: PORTAL_BRAND.descriptionZh,
    keywords: [
      'Taipei',
      'Tokyo',
      'exhibition',
      'LINE',
      'Metalcraft',
      'Plinth',
    ],
    authors: [{ name: PORTAL_BRAND.orgName }],
    creator: PORTAL_BRAND.orgName,
    publisher: PORTAL_BRAND.orgName,
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    metadataBase: new URL(PORTAL_PUBLIC_ORIGIN),
    icons: {
      icon: [
        { url: '/icon.svg', type: 'image/svg+xml' },
        { url: '/favicon.svg', type: 'image/svg+xml' },
      ],
      apple: [{ url: '/apple-icon.svg', type: 'image/svg+xml' }],
    },
    alternates: {
      canonical: '/',
    },
    openGraph: {
      type: 'website',
      locale: 'zh_TW',
      alternateLocale: ['en_US', 'ja_JP'],
      url: PORTAL_PUBLIC_ORIGIN,
      siteName: PORTAL_BRAND.appNameZh,
      title: PORTAL_BRAND.titleZh,
      description: PORTAL_BRAND.descriptionZh,
      images: [
        {
          url: '/icon.svg',
          width: 512,
          height: 512,
          alt: PORTAL_BRAND.titleZh,
        },
      ],
    },
    twitter: {
      card: 'summary',
      title: PORTAL_BRAND.titleZh,
      description: PORTAL_BRAND.descriptionZh,
      images: ['/icon.svg'],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang='zh-TW'
      data-app='metalcraft-events'
      className={sans.variable}
      suppressHydrationWarning
    >
      <head>
        <link rel='icon' href='/icon.svg' type='image/svg+xml' />
        <link rel='apple-touch-icon' href='/apple-icon.svg' />
      </head>
      <body className={`${sans.className} bg-background text-foreground`}>
        {children}
      </body>
    </html>
  );
}