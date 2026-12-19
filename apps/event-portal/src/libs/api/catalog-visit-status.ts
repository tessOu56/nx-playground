import { isVisitScheduleKnown } from '@nx-playground/api-fixtures';

import type { Event } from '@/types';

import { matchesVisitDateFilter } from './catalog-filters';

export type CatalogVisitAvailability = 'open' | 'closed' | 'unknown' | 'outside';

export function catalogVisitAvailability(
  event: Event,
  visitDate: string
): CatalogVisitAvailability | null {
  const date = visitDate.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  if (!matchesVisitDateFilter(event, date, 'within_run')) return 'outside';
  if (matchesVisitDateFilter(event, date, 'open_that_day')) return 'open';
  const hoursKnown = isVisitScheduleKnown({
    closures: event.closures,
    summaryOnly: event.summaryOnly,
    hasSessions: (event.sessions?.length ?? 0) > 0,
    hoursConfirmed: event.visitSchedule?.hoursConfirmed,
  });
  return hoursKnown ? 'closed' : 'unknown';
}
