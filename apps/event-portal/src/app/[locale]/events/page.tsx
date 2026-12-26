import { Suspense } from 'react';
import { type Metadata } from 'next';
import { connection } from 'next/server';

import { EventCatalog } from './components/EventCatalog';
import { EventCatalogSkeleton } from './components/EventCatalogSkeleton';
import { EventListError } from './components/EventListError';

import { LabelledDemoBanner } from '@/components/demo/LabelledDemoBanner';
import { LineOfficialCta } from '@/components/line/LineOfficialCta';
import { parseCatalogQuery } from '@/libs/api/catalog-query';
import { loadPortalCatalog } from '@/libs/exhibition-search/load-portal';
import { demoCopy } from '@/libs/i18n/demo-copy';
import { SITE_NAME } from '@/libs/seo/brand';
import { JsonLdScript } from '@/libs/seo/json-ld-script';
import { pageStructuredData } from '@/libs/seo/json-ld';
import { routeMetadata, titledPage } from '@/libs/seo/metadata';
import { localePath } from '@/libs/seo/site-origin';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { locale } = await params;
  const copy = demoCopy(locale);
  return routeMetadata({
    params,
    path: '/events',
    title: titledPage(SITE_NAME, copy.navEvents),
    description: copy.upcomingLead,
    searchParams,
    robots: 'faceted-if-query',
  });
}

export default async function EventsIndexPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const { locale } = await params;
  const copy = demoCopy(locale);
  const filters = parseCatalogQuery(await searchParams);

  let events: Awaited<ReturnType<typeof loadPortalCatalog>> = [];
  let catalog: Awaited<ReturnType<typeof loadPortalCatalog>> = [];
  let loadError = false;
  try {
    const hasFilters =
      filters.q.length > 0 ||
      filters.city !== 'all' ||
      filters.dates !== 'all' ||
      filters.category.length > 0 ||
      filters.visitDate.length > 0 ||
      filters.admission === 'free';
    catalog = await loadPortalCatalog();
    events = hasFilters ? await loadPortalCatalog(filters) : catalog;
  } catch {
    loadError = true;
  }

  return (
    <div className='mx-auto max-w-6xl px-4 py-8 sm:py-10'>
      <JsonLdScript
        id='events-index-jsonld'
        data={pageStructuredData({
          locale,
          title: copy.navEvents,
          description: copy.upcomingLead,
          path: '/events',
          breadcrumbs: [
            { name: SITE_NAME, path: localePath(locale, '') },
            { name: copy.navEvents, path: localePath(locale, '/events') },
          ],
        })}
      />
      <LabelledDemoBanner locale={locale} />
      <header className='mb-6 flex flex-col gap-3 sm:mb-5 sm:flex-row sm:items-end sm:justify-between lg:mb-4 lg:gap-2'>
        <div className='max-w-2xl'>
          <h1 className='font-display text-3xl font-semibold tracking-tight text-foreground eds-enter'>
            {copy.navEvents}
          </h1>
          <p className='mt-2 text-sm leading-6 text-muted-foreground sm:text-base'>
            {copy.upcomingLead}
          </p>
        </div>
        <div className='flex flex-wrap items-center gap-3'>
          <LineOfficialCta locale={locale} />
        </div>
      </header>
      {loadError ? (
        <EventListError locale={locale} />
      ) : (
        <Suspense fallback={<EventCatalogSkeleton />}>
          <EventCatalog events={events} catalog={catalog} locale={locale} />
        </Suspense>
      )}
    </div>
  );
}
