import { type Metadata } from 'next';

import { BackLink } from '@/components/nav/BackLink';
import { PageConfigs } from '@/libs';
import { demoCopy } from '@/libs/i18n/demo-copy';
import { SITE_NAME } from '@/libs/seo/brand';
import { PRIVATE_ROBOTS, portalMetadata, titledPage } from '@/libs/seo/metadata';

// 使用表單頁面配置，避免預渲染問題
export const { dynamic, revalidate, fetchCache, ssr } = PageConfigs.form;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; orderId: string; ticketId: string }>;
}): Promise<Metadata> {
  const { locale, orderId, ticketId } = await params;
  const copy = demoCopy(locale);
  return portalMetadata({
    locale,
    path: `/orders/${orderId}/tickets/${ticketId}/check-in`,
    title: titledPage(SITE_NAME, copy.showQrTitle),
    description: copy.showQrLead,
    robots: PRIVATE_ROBOTS,
  });
}

export default async function CheckInLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string; orderId: string }>;
}) {
  const { locale, orderId } = await params;
  const copy = demoCopy(locale);

  return (
    <div className='min-h-screen bg-gray-50'>
      <div className='page-container'>
        <div className='mb-8'>
          <BackLink href={`/${locale}/orders/${orderId}`} />
          <div className='text-center'>
            <h1 className='text-3xl font-bold text-gray-900 mb-2'>{copy.showQrTitle}</h1>
            <p className='text-gray-600'>{copy.showQrLead}</p>
            <p className='mt-2 text-sm text-gray-600'>{copy.showQrHint}</p>
          </div>
        </div>

        <div className='space-y-6'>{children}</div>
      </div>
    </div>
  );
}
