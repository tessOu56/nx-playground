import {
  QueryClient,
  dehydrate,
  HydrationBoundary,
} from '@tanstack/react-query';

import { BackLink } from '@/components/nav/BackLink';
import { PageConfigs, prefetchOrderPage, generateOrderMetadata } from '@/libs';

// 使用訂單詳情頁面配置，包含動態 metadata 生成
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

  // 1. 創建 QueryClient 實例
  const queryClient = new QueryClient();

  // 2. 預取頁面所需的資料
  await prefetchOrderPage(queryClient, orderId);

  // 3. 序列化資料
  const dehydratedState = dehydrate(queryClient);

  return (
    <HydrationBoundary state={dehydratedState}>
      <div className='min-h-screen bg-gray-50'>
        <div className='page-container'>
          {/* 頁面標題 */}
          <div className='mb-8'>
            <BackLink href={`/${locale}/orders`} />
            <div className='text-center'>
              <h1 className='text-3xl font-bold text-gray-900 mb-2'>報名確認</h1>
              <p className='text-gray-600'>電子票券已發放；現場付費活動請於入場時付款。</p>
            </div>
          </div>

          {/* 子頁面內容 */}
          {children}
        </div>
      </div>
    </HydrationBoundary>
  );
}
