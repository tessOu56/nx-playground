import { type Metadata } from 'next';

import { PageConfigs } from '@/libs';
import { SITE_NAME } from '@/libs/seo/brand';
import { PRIVATE_ROBOTS, portalMetadata, titledPage } from '@/libs/seo/metadata';

export const { dynamic, revalidate, fetchCache, ssr } = PageConfigs.form;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return portalMetadata({
    locale,
    path: '/feedback',
    title: titledPage(SITE_NAME, 'Feedback'),
    description: 'Send labelled-demo feedback. This form is not indexed.',
    robots: PRIVATE_ROBOTS,
  });
}

export default function FeedbackLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className='min-h-screen bg-gray-50'>
      <div className='page-container'>{children}</div>
    </div>
  );
}
