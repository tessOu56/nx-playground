import type { EventClosureSchedule } from './closure';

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
  /** From catalog `visitSchedule.hoursConfirmed` after venue template merge */
  hoursConfirmed?: boolean;
};

const WEEKDAY_SHORT_TO_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

/** 0 = Sunday … 6 = Saturday for a local ISO calendar date in the given IANA zone. */
export function isoWeekdayInTimeZone(isoDate: string, timeZone: string): number {
  if (!isIsoDate(isoDate)) return NaN;
  const noon = new Date(`${isoDate}T12:00:00.000Z`);
  const short = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
  }).format(noon);
  const key = short.replace(/\./g, '').slice(0, 3);
  return WEEKDAY_SHORT_TO_INDEX[key] ?? NaN;
}

export function isWeeklyClosedWeekday(
  isoDate: string,
  timeZone: string,
  weeklyClosedWeekdays: number[] | undefined
): boolean {
  if (!weeklyClosedWeekdays?.length) return false;
  const weekday = isoWeekdayInTimeZone(isoDate, timeZone);
  if (Number.isNaN(weekday)) return false;
  return weeklyClosedWeekdays.includes(weekday);
}

export function isVisitScheduleKnown(signals: VisitScheduleSignals): boolean {
  if (signals.hasSessions) return true;
  if (signals.hoursConfirmed) return true;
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
  hoursConfirmed?: boolean;
  weeklyClosedWeekdays?: number[];
  timeZone?: string;
}): boolean {
  const {
    visitDate,
    mode,
    runStartDate,
    runEndDate,
    closures,
    summaryOnly,
    hasSessions,
    hoursConfirmed,
    weeklyClosedWeekdays,
    timeZone = 'UTC',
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
      hoursConfirmed,
    })
  ) {
    return false;
  }
  if (isIsoDateInClosureSchedule(closures, visitDate)) return false;
  if (
    isWeeklyClosedWeekday(visitDate, timeZone, weeklyClosedWeekdays)
  ) {
    return false;
  }
  return true;
}