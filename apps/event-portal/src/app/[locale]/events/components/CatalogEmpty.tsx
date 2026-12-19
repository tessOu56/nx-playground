import { LineOfficialCta } from '@/components/line/LineOfficialCta';
import type { CatalogEmptyKind, CatalogQuery } from '@/libs/api/catalog-query';
import { demoCopy } from '@/libs/i18n/demo-copy';

export function CatalogEmpty({
  kind,
  locale,
  query,
  onClearFilters,
  onViewWithinRun,
}: {
  kind: CatalogEmptyKind;
  locale: string;
  query: CatalogQuery;
  onClearFilters?: () => void;
  onViewWithinRun?: () => void;
}) {
  const copy = demoCopy(locale);
  const title =
    kind === 'visitOpenThatDay'
      ? copy.emptyVisitOpenThatDay
      : kind === 'city' && query.city !== 'all'
        ? copy.emptyCity(query.city)
        : kind === 'ended'
          ? copy.emptyEnded
          : kind === 'search'
            ? copy.emptySearch
            : copy.emptyCatalog;
  const hint =
    kind === 'visitOpenThatDay'
      ? copy.emptyVisitOpenThatDayHint
      : kind === 'city'
        ? copy.emptyCityHint
        : kind === 'ended'
          ? copy.emptyEndedHint
          : kind === 'search'
            ? copy.emptySearchHint
            : copy.emptyCatalogHint;
  const testId =
    kind === 'visitOpenThatDay'
      ? 'events-visit-open-that-day-empty'
      : kind === 'catalog'
        ? 'events-empty'
        : `events-${kind}-empty`;

  return (
    <div
      className='rounded-xl border border-dashed border-border bg-card px-4 py-10 text-center sm:px-6 sm:py-14'
      role='status'
      data-testid={testId}
    >
      <h2 className='text-base font-semibold text-foreground sm:text-lg'>
        {title}
      </h2>
      <p className='mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground'>
        {hint}
      </p>
      <div className='mt-5 flex flex-wrap items-center justify-center gap-3'>
        {kind === 'visitOpenThatDay' && onViewWithinRun ? (
          <button
            type='button'
            onClick={onViewWithinRun}
            className='max-w-full rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90'
            data-testid='catalog-visit-switch-within-run'
          >
            {copy.viewExhibitionsWithinRun}
          </button>
        ) : null}
        {onClearFilters && kind !== 'catalog' ? (
          <button
            type='button'
            onClick={onClearFilters}
            className={
              kind === 'visitOpenThatDay'
                ? 'max-w-full rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-muted'
                : 'max-w-full rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90'
            }
          >
            {copy.clearFilters}
          </button>
        ) : null}
        <LineOfficialCta locale={locale} />
      </div>
    </div>
  );
}