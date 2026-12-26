import { type Metadata } from 'next';

import { TicketScanClient } from './TicketScanClient';

import { PageConfigs } from '@/libs';
import { demoCopy } from '@/libs/i18n/demo-copy';
import { SITE_NAME } from '@/libs/seo/brand';
import { PRIVATE_ROBOTS, portalMetadata, titledPage } from '@/libs/seo/metadata';

export const { dynamic, revalidate, fetchCache, ssr } = PageConfigs.form;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const copy = demoCopy(locale);
  return portalMetadata({
    locale,
    path: '/tickets/scan',
    title: titledPage(SITE_NAME, copy.scanTitle),
    description: copy.scanLead,
    robots: PRIVATE_ROBOTS,
  });
}

export default function TicketScanPage() {
  return (
    <div className='min-h-screen bg-gray-50'>
      <div className='page-container'>
        <TicketScanClient />
      </div>
    </div>
  );
}
