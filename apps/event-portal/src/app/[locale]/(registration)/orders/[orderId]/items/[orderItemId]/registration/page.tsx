import { type Metadata } from 'next';
import { permanentRedirect } from 'next/navigation';

import { demoCopy } from '@/libs/i18n/demo-copy';
import { SITE_NAME } from '@/libs/seo/brand';
import { PRIVATE_ROBOTS, portalMetadata, titledPage } from '@/libs/seo/metadata';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; orderId: string; orderItemId: string }>;
}): Promise<Metadata> {
  const { locale, orderId, orderItemId } = await params;
  const copy = demoCopy(locale);
  return portalMetadata({
    locale,
    path: `/orders/${orderId}/items/${orderItemId}/registration`,
    title: titledPage(SITE_NAME, copy.checkoutTitle),
    description: copy.checkoutLead,
    robots: PRIVATE_ROBOTS,
  });
}

export default async function OrderItemRegistrationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  permanentRedirect(`/${locale}/events`);
}
