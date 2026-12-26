import type { Metadata } from 'next';
import { type ReactNode } from 'react';
import './globals.css';

import { SITE_AUTHOR, SITE_NAME } from '@/libs/seo/brand';
import { portalMetadata, siteDescription, siteTitle } from '@/libs/seo/metadata';
import { DEFAULT_LOCALE } from '@/libs/constants';

export async function generateMetadata(): Promise<Metadata> {
  const defaults = portalMetadata({
    locale: DEFAULT_LOCALE,
    path: '',
    title: siteTitle(DEFAULT_LOCALE),
    description: siteDescription(DEFAULT_LOCALE),
  });
  return {
    ...defaults,
    title: {
      default: siteTitle(DEFAULT_LOCALE),
      template: `%s · ${SITE_NAME}`,
    },
    authors: [{ name: SITE_AUTHOR.name, url: SITE_AUTHOR.github }],
    creator: SITE_AUTHOR.name,
    publisher: SITE_NAME,
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    icons: {
      icon: [
        { url: '/icon.svg', type: 'image/svg+xml' },
        { url: '/favicon.svg', type: 'image/svg+xml' },
      ],
      apple: [{ url: '/apple-icon.svg', type: 'image/svg+xml' }],
    },
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
