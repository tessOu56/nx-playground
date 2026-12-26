import { type Metadata } from 'next';
import { Suspense } from 'react';

import { CheckoutLayoutSkeleton } from './components';
import { CheckoutClient } from './components/layout/CheckoutClient';

import { eventStaticParams } from '@/libs/api/event-static-params';
import { demoCopy } from '@/libs/i18n/demo-copy';
import { SITE_NAME } from '@/libs/seo/brand';
import { PRIVATE_ROBOTS, portalMetadata, titledPage } from '@/libs/seo/metadata';
import type { PaymentMethod } from '@/types';

export const dynamicParams = true;

export async function generateStaticParams() {
  return eventStaticParams();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; eventId: string }>;
}): Promise<Metadata> {
  const { locale, eventId } = await params;
  const copy = demoCopy(locale);
  return portalMetadata({
    locale,
    path: `/events/${eventId}/checkout`,
    title: titledPage(SITE_NAME, copy.checkoutTitle),
    description: copy.checkoutLead,
    robots: PRIVATE_ROBOTS,
  });
}

const paymentMethods = [
  {
    value: 'cash' as PaymentMethod,
    label: '現場付費',
    description:
      '開賣席次完成報名後發電子票；通知登記不會發票。現場活動請依現場公告付費。',
  },
];

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;

  return (
    <>
      {/* 互動功能 - Client Component 處理，會從 layout 的快取讀取事件資料 */}
      <Suspense fallback={<CheckoutLayoutSkeleton />}>
        <CheckoutClient eventId={eventId} paymentMethods={paymentMethods} />
      </Suspense>
    </>
  );
}
