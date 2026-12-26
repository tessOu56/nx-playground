import type { Metadata } from 'next';

import { demoCopy } from '@/libs/i18n/demo-copy';
import { SITE_NAME } from '@/libs/seo/brand';
import { PRIVATE_ROBOTS, portalMetadata, titledPage } from '@/libs/seo/metadata';

export async function prefetchOrderPage(
  _queryClient: unknown,
  _orderId: string
): Promise<void> {
  return undefined;
}

export async function generateOrderMetadata({
  params,
}: {
  params: Promise<{ orderId: string; locale?: string }>;
}): Promise<Metadata> {
  const { orderId, locale = 'zh-TW' } = await params;
  const copy = demoCopy(locale);
  return portalMetadata({
    locale,
    path: `/orders/${orderId}`,
    title: titledPage(SITE_NAME, `${copy.orderReceiptTitle} ${orderId}`),
    description: copy.orderReceiptLead,
    robots: PRIVATE_ROBOTS,
  });
}
