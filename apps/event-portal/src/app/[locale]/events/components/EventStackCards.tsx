import Link from 'next/link';

import { CatalogEmpty } from './CatalogEmpty';
import { Image } from '@/components';
import { highlightSegments } from '@/libs/api/catalog-highlight';
import { isIllustrativeCatalogImage } from '@/libs/api/catalog-image';
import type { CatalogEmptyKind, CatalogQuery } from '@/libs/api/catalog-query';
import { catalogVisitAvailability } from '@/libs/api/catalog-visit-status';
import { formatEventClosureLabeledInline } from '@nx-playground/api-fixtures';

import {
  isExternalExhibitionEventId,
  isMetalcraftDemoEventId,
} from '@/libs/catalog/event-origin';
import { eventListKind, regionTimeZone } from '@/libs/api/event-stack-map';
import { catalogPriceLabel, demoCopy } from '@/libs/i18n/demo-copy';
import type { Event } from '@/types';

function HighlightedText({ text, query }: { text: string; query: string }) {
  const segments = highlightSegments(text, query);
  return (
    <>
      {segments.map((segment, index) =>
        segment.match ? (
          <mark
            key={`h-${index}`}
            className='rounded-sm bg-amber-100 px-0.5 text-inherit'
          >
            {segment.text}
          </mark>
        ) : (
          <span key={`t-${index}`}>{segment.text}</span>
        )
      )}
    </>
  );
}

function formatListDateRange(event: Event, locale: string): string {
  const timeZone = regionTimeZone(event.region, event.timezone);
  const dateLocale =
    locale === 'en' ? 'en-US' : locale === 'ja' ? 'ja-JP' : 'zh-TW';
  const start = new Date(`${event.date}T00:00:00.000Z`);
  const fmt = new Intl.DateTimeFormat(dateLocale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone,
  });
  if (Number.isNaN(start.getTime())) {
    return event.date;
  }
  if (!event.endsAt) {
    return fmt.format(start);
  }
  const end = new Date(event.endsAt);
  if (Number.isNaN(end.getTime())) {
    return fmt.format(start);
  }
  const startLabel = fmt.format(start);
  const endLabel = fmt.format(end);
  return startLabel === endLabel ? startLabel : `${startLabel} – ${endLabel}`;
}

export function EventStackCards({
  events,
  locale,
  empty = 'catalog',
  emptyQuery,
  onClearFilters,
  onViewWithinRun,
  layout = 'grid',
  highlightQuery = '',
  visitDate = '',
}: {
  events: Event[];
  locale: string;
  empty?: CatalogEmptyKind;
  emptyQuery?: CatalogQuery;
  onClearFilters?: () => void;
  onViewWithinRun?: () => void;
  layout?: 'grid' | 'stack';
  highlightQuery?: string;
  visitDate?: string;
}) {
  const copy = demoCopy(locale);

  if (!events.length) {
    return (
      <CatalogEmpty
        kind={empty}
        locale={locale}
        query={
          emptyQuery ?? {
            q: '',
            city: 'all',
            dates: 'all',
            category: '',
            visitDate: '',
            visitMode: '',
          }
        }
        onClearFilters={onClearFilters}
        onViewWithinRun={onViewWithinRun}
      />
    );
  }

  return (
    <ul
      className={
        layout === 'stack'
          ? 'grid grid-cols-1 gap-5'
          : 'grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3'
      }
    >
      {events.map(event => {
        const kind = eventListKind(event);
        const domain = event.domainKind ?? 'exhibition';
        const timeZone = regionTimeZone(event.region, event.timezone);
        const dateRange = formatListDateRange(event, locale);
        const closureLabeled = formatEventClosureLabeledInline(
          event.closures,
          locale,
          timeZone
        );
        const dateLine = closureLabeled
          ? `${dateRange} · ${closureLabeled}`
          : dateRange;
        const venueLine = event.organizerName || event.venueHint || '';
        const visitAvailability = visitDate
          ? catalogVisitAvailability(event, visitDate)
          : null;
        const visitBadge =
          visitAvailability === 'open'
            ? copy.visitBadgeOpen
            : visitAvailability === 'closed'
              ? copy.visitBadgeClosed
              : visitAvailability === 'unknown'
                ? copy.visitBadgeUnknown
                : visitAvailability === 'outside'
                  ? copy.visitBadgeOutside
                  : null;
        const visitLine =
          visitAvailability === 'open'
            ? copy.visitDayOpen(visitDate)
            : visitAvailability === 'closed'
              ? copy.visitDayClosed(visitDate)
              : visitAvailability === 'unknown'
                ? copy.visitDayUnknown(visitDate)
                : visitAvailability === 'outside'
                  ? copy.visitDayOutside(visitDate)
                  : dateLine;
        const illustrative = isIllustrativeCatalogImage(event.image);
        return (
          <li
            key={event.id}
            className='flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-[box-shadow,transform] duration-[var(--motion-duration-fast,150ms)] motion-reduce:transition-none hover:shadow-md focus-within:shadow-md'
          >
            <Link
              href={`/${locale}/events/${event.id}`}
              aria-label={`${event.title} — ${copy.viewDetails}`}
              className='catalog-card group flex flex-1 flex-col text-left'
            >
              <div className='relative order-2 aspect-[16/9] overflow-hidden bg-muted md:order-1'>
                <Image
                  src={event.image}
                  alt=''
                  width={640}
                  height={360}
                  sizes='(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw'
                  className='h-full w-full object-cover'
                  fallback='/placeholder-event.svg'
                />
                {illustrative ? (
                  <p
                    className='absolute inset-x-0 bottom-0 bg-black/55 px-2 py-1 text-[11px] font-medium text-white'
                    data-testid='catalog-card-illustrative-cover'
                  >
                    {copy.illustrativeCover}
                  </p>
                ) : null}
              </div>
              <div className='order-1 flex flex-1 flex-col p-4 md:order-2'>
                <div className='mb-3 flex flex-wrap items-center gap-1.5'>
                  {visitBadge ? (
                    <span
                      className='rounded-full bg-foreground px-2 py-0.5 text-xs font-medium text-background'
                      data-testid='catalog-card-visit-badge'
                    >
                      {visitBadge}
                    </span>
                  ) : null}
                  {event.region ? (
                    <span className='rounded-full bg-foreground px-2 py-0.5 text-xs font-medium text-background'>
                      {copy.region[event.region]}
                    </span>
                  ) : null}
                  <span className='rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground'>
                    {copy.domain[domain]}
                  </span>
                  {visitBadge ? null : (
                    <span className='rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground'>
                      {copy.status[kind]}
                    </span>
                  )}
                  {event.sample ? (
                    <span className='rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900'>
                      {copy.sampleBadge}
                    </span>
                  ) : null}
                  {isMetalcraftDemoEventId(event.id) ? (
                    <span className='rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-900'>
                      {copy.metalcraftDemoBadge}
                    </span>
                  ) : null}
                  {isExternalExhibitionEventId(event.id) ? (
                    <span className='rounded-full bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-900'>
                      {copy.externalCatalogBadge}
                    </span>
                  ) : null}
                </div>
                <h2 className='break-words text-base font-semibold leading-6 tracking-tight text-foreground'>
                  <HighlightedText text={event.title} query={highlightQuery} />
                </h2>
                <p
                  className='mt-2 shrink-0 text-sm font-medium leading-5 text-foreground'
                  data-testid='catalog-card-visit-status'
                >
                  {visitLine}
                </p>
                {venueLine ? (
                  <p
                    className='mt-1 line-clamp-1 shrink-0 text-sm leading-5 text-muted-foreground'
                    data-testid='catalog-card-venue'
                  >
                    <HighlightedText text={venueLine} query={highlightQuery} />
                  </p>
                ) : null}
                {visitDate ? (
                  <p className='mt-1 text-xs leading-5 text-muted-foreground'>
                    {dateLine}
                  </p>
                ) : null}
                <p className='mt-2 text-sm text-foreground'>
                  {catalogPriceLabel(event, locale)}
                </p>
                <p className='mt-auto pt-3 text-sm font-medium text-foreground group-hover:underline'>
                  {copy.viewDetails}
                </p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
