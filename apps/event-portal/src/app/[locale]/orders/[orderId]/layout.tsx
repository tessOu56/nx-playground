import {
  QueryClient,
  dehydrate,
  HydrationBoundary,
} from '@tanstack/react-query';

import { BackLink } from '@/components/nav/BackLink';
import { PageConfigs, prefetchOrderPage, generateOrderMetadata } from '@/libs';
import { demoCopy } from '@/libs/i18n/demo-copy';

export const { dynamic, revalidate, fetchCache, ssr } = PageConfigs.orderDetail;
export const generateMetadata = generateOrderMetadata;

export default async function OrderLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string; orderId: string }>;
}) {
  const { locale, orderId } = await params;
  const copy = demoCopy(locale);

  const queryClient = new QueryClient();
  await prefetchOrderPage(queryClient, orderId);
  const dehydratedState = dehydrate(queryClient);

  return (
    <HydrationBoundary state={dehydratedState}>
      <div className='min-h-screen bg-gray-50'>
        <div className='page-container'>
          <div className='mb-8'>
            <BackLink href={`/${locale}/orders`} />
            <div className='text-center'>
              <h1 className='text-3xl font-bold text-gray-900 mb-2'>
                {copy.orderReceiptTitle}
              </h1>
              <p className='text-gray-600'>{copy.orderReceiptLead}</p>
            </div>
          </div>
          {children}
        </div>
      </div>
    </HydrationBoundary>
  );
}
