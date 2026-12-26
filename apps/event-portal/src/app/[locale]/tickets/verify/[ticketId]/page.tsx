import { type Metadata } from 'next';
import { Suspense } from 'react';

import { TicketVerifyClient } from './components/TicketVerifyClient';
import { VerifySkeleton } from './components/VerifySkeleton';

import { PageConfigs } from '@/libs';
import { demoCopy } from '@/libs/i18n/demo-copy';
import { mockTickets } from '@/libs/mock/tickets';
import { SITE_NAME } from '@/libs/seo/brand';
import { PRIVATE_ROBOTS, portalMetadata, titledPage } from '@/libs/seo/metadata';

// 使用動態頁面配置，票券驗證需要即時數據
export const { dynamic, revalidate, fetchCache, ssr } = PageConfigs.dynamic;

// 生成靜態參數
export async function generateStaticParams() {
  return mockTickets.map(ticket => ({
    ticketId: ticket.id,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; ticketId: string }>;
}): Promise<Metadata> {
  const { locale, ticketId } = await params;
  const copy = demoCopy(locale);
  return portalMetadata({
    locale,
    path: `/tickets/verify/${ticketId}`,
    title: titledPage(SITE_NAME, copy.showQrTitle),
    description: copy.showQrLead,
    robots: PRIVATE_ROBOTS,
  });
}

export default function TicketVerifyPage({
  params,
}: {
  params: Promise<{ ticketId: string }>;
}) {
  return (
    <div className='min-h-screen bg-gray-50'>
      <div className='page-container'>
        <Suspense fallback={<VerifySkeleton />}>
          <TicketVerifyClient params={params} />
        </Suspense>
      </div>
    </div>
  );
}
