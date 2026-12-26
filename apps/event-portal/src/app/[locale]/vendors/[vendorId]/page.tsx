import { type Metadata } from 'next';
import { permanentRedirect } from 'next/navigation';

import { SITE_NAME } from '@/libs/seo/brand';
import { PRIVATE_ROBOTS, portalMetadata, titledPage } from '@/libs/seo/metadata';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; vendorId: string }>;
}): Promise<Metadata> {
  const { locale, vendorId } = await params;
  return portalMetadata({
    locale,
    path: `/vendors/${vendorId}`,
    title: titledPage(SITE_NAME, 'Vendor'),
    description: 'Organizer vendor pages redirect to the public catalog.',
    robots: PRIVATE_ROBOTS,
  });
}

export default async function VendorDetailPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  permanentRedirect(`/${locale}/events`);
}
