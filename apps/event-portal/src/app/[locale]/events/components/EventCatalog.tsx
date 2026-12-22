'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';

import { CatalogSearchStatus } from './CatalogSearchStatus';
import { EventCatalogSkeleton } from './EventCatalogSkeleton';
import { EventStackCards } from './EventStackCards';

import { Input } from '@/components';
import { DatePicker } from '@nx-playground/ui-components';
import {
  type DateFilter,
  type VisitDateMode,
  uniqueCategories,
} from '@/libs/api/catalog-filters';
import {
  catalogEmptyKind,
  catalogQueryString,
  commitSearchText,
  MAX_QUERY_TEXT,
  parseCatalogQuery,
  rememberCatalogHref,
  sameCatalogQuery,
  type CatalogQuery,
} from '@/libs/api/catalog-query';
import {
  SEARCH_DEBOUNCE_MS,
  SEARCH_PENDING_MS,
  SEARCH_SLOW_MS,
  catalogSearchErrorFromStatus,
  isAbortError,
  parseRetryAfterSec,
  type CatalogSearchErrorKind,
} from '@/libs/api/catalog-search-ui';
import {
  catalogCategoryKey,
  catalogCategoryLabel,
} from '@/libs/catalog/category-label';
import { splitDemoCatalogEvents } from '@/libs/catalog/demo-catalog';
import { demoCopy } from '@/libs/i18n/demo-copy';
import type { Event } from '@/types';

function chipClass(active: boolean): string {
  return [
    'min-h-11 rounded-full px-3 py-1.5 text-sm font-medium transition-colors motion-reduce:transition-none sm:min-h-9 lg:min-h-8 lg:px-2.5 lg:py-1 lg:text-xs',
    active
      ? 'bg-foreground text-background'
      : 'bg-card text-foreground ring-1 ring-inset ring-border hover:bg-muted',
  ].join(' ');
}

export function EventCatalog({
  events,
  catalog,
  locale,
}: {
  events: Event[];
  catalog?: Event[];
  locale: string;
}) {
  const copy = demoCopy(locale);
  const catalogResultsId = useId();
  const router = useRouter();
  const pathname = usePathname() || `/${locale}/events`;
  const searchParams = useSearchParams();
  const filters = useMemo(
    () => parseCatalogQuery(searchParams),
    [searchParams]
  );
  const source = catalog ?? events;
  const exhibitionSource = useMemo(
    () => splitDemoCatalogEvents(source).exhibitions,
    [source]
  );
  const categories = useMemo(() => {
    const seen = new Set<string>();
    const options: { value: string; label: string }[] = [];
    for (const raw of uniqueCategories(exhibitionSource)) {
      const value = catalogCategoryKey(raw);
      if (seen.has(value)) continue;
      seen.add(value);
      options.push({ value, label: catalogCategoryLabel(raw, locale) });
    }
    return options.sort((a, b) => a.label.localeCompare(b.label, locale));
  }, [exhibitionSource, locale]);
  const [results, setResults] = useState(events);
  const exhibitionResults = useMemo(
    () => splitDemoCatalogEvents(results).exhibitions,
    [results]
  );
  const demoResults = useMemo(
    () => splitDemoCatalogEvents(results).demos,
    [results]
  );
  const [draftQ, setDraftQ] = useState(filters.q);
  const [pending, setPending] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<CatalogSearchErrorKind | null>(null);
  const [retryAfterSec, setRetryAfterSec] = useState<number | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const advancedFilterActive =
    filters.dates !== 'all' ||
    filters.category.length > 0 ||
    filters.admission === 'free';
  const [advancedOpen, setAdvancedOpen] = useState(advancedFilterActive);
  const filtersRef = useRef(filters);
  const pendingQuery = useRef<CatalogQuery | null>(null);
  const queryEpoch = useRef(0);
  const skipUrlSync = useRef(false);
  const composing = useRef(false);
  const lastOkQs = useRef<string | null>(null);

  if (
    pendingQuery.current &&
    sameCatalogQuery(filters, pendingQuery.current)
  ) {
    pendingQuery.current = null;
  }
  // Keep debounce from reading a stale URL query while router.replace/push
  // has not yet updated searchParams (e.g. 「清除篩選」 after a dated list).
  filtersRef.current = pendingQuery.current ?? filters;
  if (lastOkQs.current === null) {
    lastOkQs.current = catalogQueryString(filters);
  }

  useEffect(() => {
    setResults(events);
    lastOkQs.current = catalogQueryString(filtersRef.current);
    setPending(false);
    setSlow(false);
    setError(null);
  }, [events]);

  useEffect(() => {
    if (advancedFilterActive) setAdvancedOpen(true);
  }, [advancedFilterActive]);

  useEffect(() => {
    if (skipUrlSync.current) {
      skipUrlSync.current = false;
      setDraftQ(prev =>
        commitSearchText(prev) === filters.q ? prev : filters.q
      );
      return;
    }
    setDraftQ(filters.q);
  }, [filters.q]);

  const applyQuery = useCallback(
    (query: CatalogQuery, history: 'replace' | 'push') => {
      const next: CatalogQuery = {
        ...query,
        q: commitSearchText(query.q),
        category: commitSearchText(query.category),
      };
      if (sameCatalogQuery(next, filtersRef.current)) return;
      pendingQuery.current = next;
      filtersRef.current = next;
      skipUrlSync.current = true;
      const qs = catalogQueryString(next);
      const href = qs ? `${pathname}?${qs}` : pathname;
      rememberCatalogHref(locale, href);
      if (history === 'push') {
        router.push(href, { scroll: false });
      } else {
        router.replace(href, { scroll: false });
      }
    },
    [locale, pathname, router]
  );

  useEffect(() => {
    const committed = commitSearchText(draftQ);
    if (committed === filtersRef.current.q) return;
    const epoch = queryEpoch.current;
    const timer = window.setTimeout(() => {
      if (composing.current || epoch !== queryEpoch.current) return;
      applyQuery({ ...filtersRef.current, q: committed }, 'replace');
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [applyQuery, draftQ]);

  useEffect(() => {
    const qs = catalogQueryString(filters);
    const href = qs ? `${pathname}?${qs}` : pathname;
    rememberCatalogHref(locale, href);
  }, [filters, locale, pathname]);

  useEffect(() => {
    const qs = catalogQueryString(filters);
    const controller = new AbortController();
    let pendingTimer: number | undefined;
    let slowTimer: number | undefined;
    let cancelled = false;

    const backgroundRefresh = lastOkQs.current === qs;
    if (!backgroundRefresh) {
      pendingTimer = window.setTimeout(() => {
        if (!cancelled) setPending(true);
        slowTimer = window.setTimeout(() => {
          if (!cancelled) setSlow(true);
        }, SEARCH_SLOW_MS);
      }, SEARCH_PENDING_MS);
    }

    void (async () => {
      try {
        const response = await fetch(
          `/api/exhibitions/search?${qs}${qs ? '&' : ''}limit=48`,
          { signal: controller.signal, cache: 'no-store' }
        );
        if (cancelled) return;
        const kind = catalogSearchErrorFromStatus(response.status);
        if (kind) {
          setError(kind);
          setRetryAfterSec(
            parseRetryAfterSec(response.headers.get('retry-after'))
          );
          if (lastOkQs.current !== qs) setResults([]);
          return;
        }
        const body = (await response.json()) as { items?: Event[] };
        if (!Array.isArray(body.items)) {
          setError('generic');
          setRetryAfterSec(null);
          if (lastOkQs.current !== qs) setResults([]);
          return;
        }
        lastOkQs.current = qs;
        setError(null);
        setRetryAfterSec(null);
        setResults(body.items);
      } catch (caught) {
        if (cancelled || isAbortError(caught)) return;
        setError('network');
        setRetryAfterSec(null);
        if (lastOkQs.current !== qs) setResults([]);
      } finally {
        if (!cancelled) {
          setPending(false);
          setSlow(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(pendingTimer);
      if (slowTimer) window.clearTimeout(slowTimer);
      controller.abort();
    };
  }, [filters, retryNonce]);

  const setFilters = (
    next: Partial<CatalogQuery>,
    history: 'replace' | 'push' = 'push'
  ) => {
    applyQuery(
      {
        ...filtersRef.current,
        q: commitSearchText(draftQ),
        ...next,
      },
      history
    );
  };

  const emptyKind = catalogEmptyKind({
    total: exhibitionSource.length,
    filtered: exhibitionResults.length,
    query: filters,
  });

  const hasActiveFilters =
    filters.q.length > 0 ||
    filters.city !== 'all' ||
    filters.dates !== 'all' ||
    filters.category.length > 0 ||
    filters.visitDate.length > 0 ||
    filters.admission === 'free';

  const visitModeLabel =
    filters.visitMode === 'open_that_day'
      ? copy.visitModeOpenThatDay
      : copy.visitModeWithinRun;

  const clearFilters = () => {
    queryEpoch.current += 1;
    setDraftQ('');
    applyQuery(
      {
        q: '',
        city: 'all',
        dates: 'all',
        category: '',
        visitDate: '',
        visitMode: '',
        admission: '',
      },
      'push'
    );
  };

  const pickerLocale =
    locale === 'en' ? 'en' : locale === 'ja' ? 'ja' : 'zh-TW';

  const onSearchChange = (value: string) => {
    setDraftQ(value.slice(0, MAX_QUERY_TEXT));
  };

  const flushSearch = () => {
    applyQuery({ ...filtersRef.current, q: draftQ }, 'replace');
  };

  const clearSearch = () => {
    setDraftQ('');
    applyQuery({ ...filtersRef.current, q: '' }, 'replace');
  };

  const showSkeleton =
    pending && exhibitionResults.length === 0 && demoResults.length === 0 && !error;
  const showEmpty =
    !pending && !error && exhibitionResults.length === 0 && demoResults.length === 0;

  return (
    <div className='space-y-6'>
      <form
        className='space-y-3 lg:space-y-2'
        role='search'
        aria-label={copy.searchEvents}
        data-testid='catalog-filter-bar'
        onSubmit={event => {
          event.preventDefault();
          flushSearch();
        }}
      >
        <div className='lg:max-w-xl'>
          <label
            htmlFor='event-search'
            className='mb-1 block text-sm font-medium text-foreground lg:sr-only'
          >
            {copy.searchEvents}
          </label>
          <div className='relative'>
            <Input
              id='event-search'
              name='q'
              type='search'
              value={draftQ}
              onChange={event => onSearchChange(event.target.value)}
              onCompositionStart={() => {
                composing.current = true;
              }}
              onCompositionEnd={event => {
                composing.current = false;
                onSearchChange(event.currentTarget.value);
                applyQuery(
                  { ...filters, q: event.currentTarget.value },
                  'replace'
                );
              }}
              onKeyDown={event => {
                if (event.key === 'Escape' && draftQ) {
                  event.preventDefault();
                  clearSearch();
                }
              }}
              placeholder={copy.searchEventsPlaceholder}
              className='h-11 w-full pr-12 text-base sm:h-10 sm:text-sm'
              autoComplete='off'
              enterKeyHint='search'
              maxLength={MAX_QUERY_TEXT}
              spellCheck={false}
              aria-describedby='event-search-hint event-search-kbd'
              aria-controls={catalogResultsId}
            />
            {draftQ ? (
              <button
                type='button'
                onClick={clearSearch}
                className='absolute right-1.5 top-1/2 min-h-9 min-w-9 -translate-y-1/2 rounded-md text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground'
                aria-label={copy.clearSearch}
              >
                ×
              </button>
            ) : null}
          </div>
          <div className='mt-1 flex items-start justify-between gap-3 lg:hidden'>
            <p
              id='event-search-hint'
              className='text-xs leading-5 text-muted-foreground'
            >
              {copy.searchHint}
            </p>
            <p id='event-search-kbd' className='sr-only'>
              {copy.searchKeyboardHint}
            </p>
            {draftQ.length >= 64 ? (
              <p className='shrink-0 text-xs tabular-nums text-muted-foreground'>
                {copy.queryLimit(draftQ.length, MAX_QUERY_TEXT)}
              </p>
            ) : null}
          </div>
        </div>

        <div className='lg:flex lg:flex-wrap lg:items-end lg:gap-3'>
        <fieldset className='space-y-1.5 lg:min-w-0 lg:flex-1 lg:space-y-1'>
          <legend className='text-sm font-medium text-foreground lg:text-xs'>
            {copy.filterCity}
          </legend>
          <div className='flex flex-wrap gap-1.5 lg:gap-1'>
            {(
              [
                ['all', copy.allCities],
                ['TAIPEI', copy.region.TAIPEI],
                ['TOKYO', copy.region.TOKYO],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type='button'
                className={chipClass(filters.city === value)}
                aria-pressed={filters.city === value}
                onClick={() => setFilters({ city: value }, 'push')}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className='space-y-1.5 lg:min-w-[11rem] lg:space-y-1'>
          <legend className='text-sm font-medium text-foreground lg:text-xs'>
            {copy.filterVisitDate}
          </legend>
          <DatePicker
            id='event-visit-date'
            locale={pickerLocale}
            value={filters.visitDate || undefined}
            placeholder={copy.filterVisitDate}
            aria-label={copy.filterVisitDate}
            onChange={isoDate => {
              setFilters(
                {
                  visitDate: isoDate,
                  visitMode: (filters.visitMode ||
                    'within_run') as VisitDateMode,
                },
                'push'
              );
            }}
          />
          {filters.visitDate ? (
            <div className='flex min-w-0 flex-wrap gap-1.5 pt-1 lg:gap-1'>
              {(
                [
                  ['within_run', copy.visitModeWithinRun],
                  ['open_that_day', copy.visitModeOpenThatDay],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type='button'
                  className={chipClass(filters.visitMode === value)}
                  aria-pressed={filters.visitMode === value}
                  onClick={() =>
                    setFilters({ visitMode: value as VisitDateMode }, 'push')
                  }
                >
                  {label}
                </button>
              ))}
              <button
                type='button'
                className='min-h-9 text-sm font-medium text-muted-foreground underline-offset-2 hover:underline'
                onClick={() =>
                  setFilters({ visitDate: '', visitMode: '' }, 'push')
                }
              >
                {copy.clearVisitDate}
              </button>
            </div>
          ) : null}
        </fieldset>

          <div className='lg:contents'>
            <button
              type='button'
              className='flex min-h-11 w-full items-center justify-between rounded-md border border-border bg-card px-3 text-sm font-medium text-foreground lg:hidden'
              aria-expanded={advancedOpen}
              aria-controls='catalog-advanced-filters'
              data-testid='catalog-advanced-filters-toggle'
              onClick={() => setAdvancedOpen(open => !open)}
            >
              <span>{copy.advancedFilters}</span>
              <span aria-hidden='true'>{advancedOpen ? '−' : '+'}</span>
            </button>
            <div
              id='catalog-advanced-filters'
              className={
                advancedOpen
                  ? 'mt-3 grid gap-3 sm:grid-cols-2 lg:contents'
                  : 'hidden lg:contents'
              }
            >
              <div className='lg:min-w-[10.5rem]'>
                <label
                  htmlFor='event-dates'
                  className='mb-1 block text-sm font-medium text-foreground lg:text-xs'
                >
                  {copy.filterStatus}
                </label>
                <select
                  id='event-dates'
                  value={filters.dates}
                  onChange={event =>
                    setFilters(
                      { dates: event.target.value as DateFilter },
                      'push'
                    )
                  }
                  className='flex h-11 w-full rounded-md border border-border bg-card px-3 text-base text-foreground sm:h-10 sm:text-sm lg:h-9 lg:text-xs'
                >
                  <option value='all'>{copy.allEvents}</option>
                  <option value='now'>{copy.nowShowing}</option>
                  <option value='upcoming'>{copy.upcoming}</option>
                  <option value='month'>{copy.thisMonth}</option>
                  <option value='past'>{copy.pastEvents}</option>
                </select>
              </div>
              <div className='lg:min-w-[8rem]'>
                <p className='mb-1 text-sm font-medium text-foreground lg:text-xs'>
                  {copy.filterAdmission}
                </p>
                <button
                  type='button'
                  className={chipClass(filters.admission === 'free')}
                  aria-pressed={filters.admission === 'free'}
                  data-testid='catalog-admission-free'
                  onClick={() =>
                    setFilters(
                      {
                        admission: filters.admission === 'free' ? '' : 'free',
                      },
                      'push'
                    )
                  }
                >
                  {copy.admissionFree}
                </button>
              </div>
              {categories.length > 0 ? (
                <div className='lg:min-w-[10.5rem]'>
                  <label
                    htmlFor='event-category'
                    className='mb-1 block text-sm font-medium text-foreground lg:text-xs'
                  >
                    {copy.filterCategory}
                  </label>
                  <select
                    id='event-category'
                    value={catalogCategoryKey(filters.category)}
                    onChange={event =>
                      setFilters({ category: event.target.value }, 'push')
                    }
                    className='flex h-11 w-full rounded-md border border-border bg-card px-3 text-base text-foreground sm:h-10 sm:text-sm lg:h-9 lg:text-xs'
                  >
                    <option value=''>{copy.allCategories}</option>
                    {categories.map(item => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {filters.visitDate ? (
          <p
            className='rounded-md border border-border bg-muted px-3 py-2 text-sm font-medium text-foreground lg:py-1.5 lg:text-xs'
            data-testid='catalog-visit-filter-active'
          >
            {copy.activeVisitFilter(filters.visitDate, visitModeLabel)}
          </p>
        ) : null}
      </form>

      <div className='flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground'>
        <p aria-live='polite'>{copy.eventCount(exhibitionResults.length)}</p>
        {hasActiveFilters ? (
          <button
            type='button'
            onClick={clearFilters}
            className='min-h-9 font-medium text-foreground underline-offset-2 hover:underline'
          >
            {copy.clearFilters}
          </button>
        ) : null}
      </div>

      <CatalogSearchStatus
        locale={locale}
        pending={pending}
        slow={slow}
        error={error}
        retryAfterSec={retryAfterSec}
        onRetry={() => setRetryNonce(value => value + 1)}
      />

      <div
        id={catalogResultsId}
        data-testid='catalog-results'
        aria-busy={pending}
        aria-label={copy.resultsLabel}
        className={
          pending && exhibitionResults.length > 0
            ? 'opacity-70 transition-opacity motion-reduce:transition-none'
            : undefined
        }
      >
        {showSkeleton ? (
          <EventCatalogSkeleton showFilters={false} />
        ) : showEmpty || exhibitionResults.length > 0 ? (
          <EventStackCards
            events={showEmpty ? [] : exhibitionResults}
            locale={locale}
            empty={emptyKind ?? 'catalog'}
            emptyQuery={filters}
            highlightQuery={filters.q}
            visitDate={filters.visitDate}
            onClearFilters={hasActiveFilters ? clearFilters : undefined}
            onViewWithinRun={
              emptyKind === 'visitOpenThatDay' && filters.visitDate
                ? () =>
                    setFilters({ visitMode: 'within_run' as VisitDateMode }, 'push')
                : undefined
            }
          />
        ) : null}
      </div>

      {demoResults.length > 0 ? (
        <section className='mt-10' data-testid='catalog-demo-events'>
          <h2 className='font-display text-xl font-semibold text-foreground'>
            {copy.demoEventsTitle}
          </h2>
          <p className='mt-1 text-sm leading-6 text-muted-foreground'>
            {copy.demoEventsHint}
          </p>
          <div className='mt-4'>
            <EventStackCards
              events={demoResults}
              locale={locale}
              highlightQuery={filters.q}
              visitDate={filters.visitDate}
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}
