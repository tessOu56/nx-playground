import { type Metadata } from 'next';
import { type ReactNode } from 'react';

import { demoCopy } from '@/libs/i18n/demo-copy';
import { SITE_NAME } from '@/libs/seo/brand';
import { PRIVATE_ROBOTS, portalMetadata, titledPage } from '@/libs/seo/metadata';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const copy = demoCopy(locale);
  return portalMetadata({
    locale,
    path: '/account',
    title: titledPage(SITE_NAME, copy.navAccount),
    description: copy.guestSignup,
    robots: PRIVATE_ROBOTS,
  });
}

export default function AccountLayout({ children }: { children: ReactNode }) {
  return children;
}
