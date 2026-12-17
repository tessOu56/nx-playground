import { type Metadata } from 'next';
import { Suspense } from 'react';

import { CheckoutLayoutSkeleton } from './components';
import { CheckoutClient } from './components/layout/CheckoutClient';

import { eventStaticParams } from '@/libs/api/event-static-params';
import type { PaymentMethod } from '@/types';

export const dynamicParams = true;

export async function generateStaticParams() {
  return eventStaticParams();
}

// 固定 metadata
export const metadata: Metadata = {
  title: '活動報名 | Metalcraft Events',
  description: '選擇票種完成報名（免費或現場付費，無線上收款）',
  robots: 'noindex, nofollow',
};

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
