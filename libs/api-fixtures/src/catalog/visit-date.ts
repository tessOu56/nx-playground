import type { EventClosureSchedule } from './closure.js';

export type CatalogVisitDateMode = 'within_run' | 'open_that_day';

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** Calendar date (YYYY-MM-DD) for an instant in the given IANA timezone. */
export function isoDateInTimeZone(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function isIsoDateInClosureSchedule(
  schedule: EventClosureSchedule | undefined,
  isoDate: string
): boolean {
  if (!schedule?.periods.length || !isIsoDate(isoDate)) return false;
  return schedule.periods.some(
    period => isoDate >= period.startDate && isoDate <= period.endDate
  );
}

/** Signals whether daily open/closed hours are known enough for `open_that_day`. */
export type VisitScheduleSignals = {
  closures?: EventClosureSchedule;
  /** Scrape-only listing — run dates only, no weekly hours */
  summaryOnly?: boolean;
  /** Ticketed sessions imply scheduled opening */
  hasSessions?: boolean;
};

export function isVisitScheduleKnown(signals: VisitScheduleSignals): boolean {
  if (signals.hasSessions) return true;
  if (signals.closures?.periods.length) return true;
  if (signals.summaryOnly) return false;
  return true;
}

export function matchesCatalogVisitDate(input: {
  visitDate: string;
  mode: CatalogVisitDateMode;
  runStartDate: string;
  runEndDate: string;
  closures?: EventClosureSchedule;
  summaryOnly?: boolean;
  hasSessions?: boolean;
}): boolean {
  const {
    visitDate,
    mode,
    runStartDate,
    runEndDate,
    closures,
    summaryOnly,
    hasSessions,
  } = input;
  if (!isIsoDate(visitDate)) return true;
  if (!isIsoDate(runStartDate) || !isIsoDate(runEndDate)) return false;
  if (visitDate < runStartDate || visitDate > runEndDate) return false;
  if (mode === 'within_run') return true;
  if (
    !isVisitScheduleKnown({
      closures,
      summaryOnly,
      hasSessions,
    })
  ) {
    return false;
  }
  return !isIsoDateInClosureSchedule(closures, visitDate);
}