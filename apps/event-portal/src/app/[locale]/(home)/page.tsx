import { type Metadata } from 'next';
import { connection } from 'next/server';

import { FeaturedCities } from './components/FeaturedCities';
import { HeroSection } from './components/HeroSection';
import { UserFlowSection } from './components/UserFlowSection';

import { loadPortalCatalog } from '@/libs/exhibition-search/load-portal';
import { demoCopy } from '@/libs/i18n/demo-copy';
import { SITE_NAME } from '@/libs/seo/brand';
import { JsonLdScript } from '@/libs/seo/json-ld-script';
import { pageStructuredData } from '@/libs/seo/json-ld';
import { portalMetadata, titledPage } from '@/libs/seo/metadata';
import { localePath } from '@/libs/seo/site-origin';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const copy = demoCopy(locale);
  return portalMetadata({
    locale,
    path: '',
    title: titledPage(SITE_NAME, copy.homeTitle),
    description: copy.homeLead,
  });
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  await connection();
  const { locale } = await params;
  const copy = demoCopy(locale);
  let events: Awaited<ReturnType<typeof loadPortalCatalog>> = [];
  try {
    events = await loadPortalCatalog();
  } catch {
    events = [];
  }

  return (
    <div className='min-h-screen bg-background'>
      <JsonLdScript
        id='home-jsonld'
        data={pageStructuredData({
          locale,
          title: copy.homeTitle,
          description: copy.homeLead,
          path: '',
          breadcrumbs: [{ name: SITE_NAME, path: localePath(locale, '') }],
        })}
      />
      <HeroSection />
      <FeaturedCities events={events} locale={locale} />
      <UserFlowSection locale={locale} />
    </div>
  );
}
