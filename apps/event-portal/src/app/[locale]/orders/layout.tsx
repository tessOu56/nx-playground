import { type Metadata } from 'next';

import { PageConfigs } from '@/libs';
import { demoCopy } from '@/libs/i18n/demo-copy';
import { SITE_NAME } from '@/libs/seo/brand';
import { PRIVATE_ROBOTS, portalMetadata, titledPage } from '@/libs/seo/metadata';

export const { dynamic, revalidate, fetchCache, ssr } = PageConfigs.dynamic;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const copy = demoCopy(locale);
  return portalMetadata({
    locale,
    path: '/orders',
    title: titledPage(SITE_NAME, copy.navTickets),
    description: copy.orderReceiptLead,
    robots: PRIVATE_ROBOTS,
  });
}

export default function OrdersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className='min-h-screen bg-gray-50'>
      <div className='page-container'>{children}</div>
    </div>
  );
}
