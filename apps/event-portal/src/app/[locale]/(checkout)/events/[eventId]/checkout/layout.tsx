import {
  QueryClient,
  dehydrate,
  HydrationBoundary,
} from '@tanstack/react-query';

import { CheckoutMockBanner } from './components/layout/CheckoutMockBanner';
import { CheckoutPageIntro } from './components/layout/CheckoutPageIntro';

import { BackLink } from '@/components/nav/BackLink';
import { PageConfigs, prefetchEventPage } from '@/libs';

// 使用結帳頁面配置，需要即時處理付款
export const { dynamic, revalidate, fetchCache, ssr } = PageConfigs.checkout;

export default async function CheckoutLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string; eventId: string }>;
}) {
  const { locale, eventId } = await params;

  // 1. 創建 QueryClient 實例
  const queryClient = new QueryClient();

  // 2. 預取頁面所需的資料
  await prefetchEventPage(queryClient, eventId);

  // 3. 序列化資料
  const dehydratedState = dehydrate(queryClient);

  return (
    <HydrationBoundary state={dehydratedState}>
      <div className='min-h-screen bg-gray-50'>
        <div className='page-container'>
          {/* 頁面標題 - 結帳專用 */}
          <div className='mb-8'>
            <BackLink href={`/${locale}/events/${eventId}`} />
            <div
              className='mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900'
              role='note'
              data-testid='checkout-mock-payment-banner'
            >
              <CheckoutMockBanner eventId={eventId} locale={locale} />
            </div>
            <div className='text-center'>
              <CheckoutPageIntro eventId={eventId} locale={locale} />
            </div>
          </div>

          {/* 子頁面內容 */}
          <div className='space-y-6'>{children}</div>
        </div>
      </div>
    </HydrationBoundary>
  );
}