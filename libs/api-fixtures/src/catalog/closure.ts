export type LocalizedClosureNote = {
  'zh-TW'?: string;
  en?: string;
  ja?: string;
};

export type EventClosurePeriod = {
  /** ISO date (YYYY-MM-DD) in the event timezone */
  startDate: string;
  endDate: string;
  note?: LocalizedClosureNote;
};

export type EventClosureSchedule = {
  periods: EventClosurePeriod[];
  /** Optional short label shown next to run dates */
  summary?: LocalizedClosureNote;
};

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function parseEventClosureSchedule(
  raw: unknown
): EventClosureSchedule | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const record = raw as Record<string, unknown>;
  if (!Array.isArray(record.periods)) return undefined;
  const periods: EventClosurePeriod[] = [];
  for (const item of record.periods) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const row = item as Record<string, unknown>;
    const startDate = typeof row.startDate === 'string' ? row.startDate : '';
    const endDate = typeof row.endDate === 'string' ? row.endDate : '';
    if (!isIsoDate(startDate) || !isIsoDate(endDate)) continue;
    periods.push({
      startDate,
      endDate,
      note:
        row.note && typeof row.note === 'object' && !Array.isArray(row.note)
          ? (row.note as LocalizedClosureNote)
          : undefined,
    });
  }
  if (periods.length === 0) return undefined;
  return {
    periods,
    summary:
      record.summary &&
      typeof record.summary === 'object' &&
      !Array.isArray(record.summary)
        ? (record.summary as LocalizedClosureNote)
        : undefined,
  };
}

function localeKey(locale: string): keyof LocalizedClosureNote {
  if (locale === 'en') return 'en';
  if (locale === 'ja') return 'ja';
  return 'zh-TW';
}

function formatPeriod(
  period: EventClosurePeriod,
  locale: string,
  timeZone: string
): string {
  const dateLocale =
    locale === 'en' ? 'en-US' : locale === 'ja' ? 'ja-JP' : 'zh-TW';
  const fmt = new Intl.DateTimeFormat(dateLocale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone,
  });
  const start = new Date(`${period.startDate}T00:00:00.000Z`);
  const end = new Date(`${period.endDate}T00:00:00.000Z`);
  const range = `${fmt.format(start)} – ${fmt.format(end)}`;
  const note = period.note?.[localeKey(locale)]?.trim();
  return note ? `${range}（${note}）` : range;
}

export function formatEventClosureInline(
  schedule: EventClosureSchedule | undefined,
  locale: string,
  timeZone: string
): string | undefined {
  if (!schedule?.periods.length) return undefined;
  const summary = schedule.summary?.[localeKey(locale)]?.trim();
  if (summary) return summary;
  return schedule.periods
    .map(period => formatPeriod(period, locale, timeZone))
    .join(locale === 'en' ? '; ' : '、');
}

export function closureLabelForLocale(locale: string): string {
  if (locale === 'en') return 'Closed';
  if (locale === 'ja') return '休館';
  return '休館';
}

/** Removes a redundant leading closure label when summary text already includes it. */
export function stripRedundantClosureLabelPrefix(
  text: string,
  locale: string
): string {
  const trimmed = text.trim();
  if (!trimmed) return trimmed;
  if (locale === 'en') {
    return trimmed.replace(/^\s*Closed\s*[:：]?\s*/i, '');
  }
  return trimmed.replace(/^\s*休館\s*[:：]\s*/, '');
}

/**
 * Single labeled closure line for catalog cards and detail headers
 * (e.g. `休館：12/28–1/5 年末年始` without duplicating the label).
 */
export function formatEventClosureLabeledInline(
  schedule: EventClosureSchedule | undefined,
  locale: string,
  timeZone: string
): string | undefined {
  const inline = formatEventClosureInline(schedule, locale, timeZone);
  if (!inline) return undefined;
  const label = closureLabelForLocale(locale);
  const body = stripRedundantClosureLabelPrefix(inline, locale);
  return `${label}：${body}`;
}