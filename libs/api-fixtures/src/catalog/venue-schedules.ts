import type { EventClosurePeriod, EventClosureSchedule } from './closure';
import { parseEventClosureSchedule } from './closure';

/** Catalog data `visitSchedule` — structured open/closed signals for `open_that_day`. */
export type CatalogVisitSchedule = {
  /**
   * When true, `open_that_day` may evaluate `weeklyClosedWeekdays` and merged
   * `closures`. When false or missing on a scrape row, the listing stays out of
   * `open_that_day` unless it has sessions or event-level closures.
   */
  hoursConfirmed: boolean;
  /** 0 = Sunday … 6 = Saturday, interpreted in the event IANA timezone. */
  weeklyClosedWeekdays?: number[];
  /** Honest label when only partial rules are known (shown in fixture audit docs). */
  confirmationNote?: string;
};

export type VenueScheduleTemplate = {
  visitSchedule: CatalogVisitSchedule;
  /** Venue-wide closure windows merged under each exhibition's `closures`. */
  closurePeriods?: EventClosurePeriod[];
  closureSummary?: EventClosureSchedule['summary'];
  /** Reference for maintainers (not shipped to portal UI). */
  sourceHint?: string;
};

/**
 * SSOT for fixture/collector venue keys (`data.source` or top-level `source`).
 * Only include rules traced to official visitor pages or existing fixture closure rows.
 */
export const VENUE_SCHEDULE_BY_SOURCE: Readonly<
  Record<string, VenueScheduleTemplate>
> = {
  'tfam-official': {
    sourceHint: 'https://www.tfam.museum/Visit/Visit_Hours.aspx',
    visitSchedule: {
      hoursConfirmed: true,
      weeklyClosedWeekdays: [1],
      confirmationNote: '週一休館（北美館開館時間頁）',
    },
  },
  huashan1914: {
    sourceHint: 'https://www.huashan1914.com/visit',
    visitSchedule: {
      hoursConfirmed: true,
      confirmationNote: '園區例行開放；個展仍以展間公告為準',
    },
  },
  songshanculturalpark: {
    sourceHint: 'https://www.songshanculturalpark.org/visit',
    visitSchedule: {
      hoursConfirmed: true,
      weeklyClosedWeekdays: [1],
      confirmationNote: '週一休館（松山文創園區開放時間）',
    },
  },
  'nact-tokyo': {
    sourceHint: 'https://www.nact.jp/english/information/access/',
    visitSchedule: {
      hoursConfirmed: true,
      weeklyClosedWeekdays: [2],
      confirmationNote: '火曜休館（国立新美術館）',
    },
    closurePeriods: [
      {
        startDate: '2026-12-28',
        endDate: '2027-01-05',
        note: {
          'zh-TW': '年末年始休館（國立美術館官網公告）',
          en: 'Year-end closure (per NACT official site)',
          ja: '年末年始休館（国立美術館公式）',
        },
      },
    ],
    closureSummary: {
      'zh-TW': '12/28–1/5 年末年始',
      en: 'Dec 28–Jan 5 (year-end)',
      ja: '12/28–1/5 年末年始',
    },
  },
  'mori-art-museum': {
    sourceHint: 'https://www.mori.art.museum/en/about/access/',
    visitSchedule: {
      hoursConfirmed: true,
      confirmationNote: '無固定週休；休館以官網行事曆為準',
    },
  },
  'teien-art-museum': {
    sourceHint: 'https://www.teien-art-museum.ne.jp/en/about/access/',
    visitSchedule: {
      hoursConfirmed: true,
      weeklyClosedWeekdays: [1],
      confirmationNote: '月曜休館（庭園美術館）',
    },
  },
  'mot-tokyo': {
    sourceHint: 'https://www.mot-art-museum.jp/information/access/',
    visitSchedule: {
      hoursConfirmed: true,
      weeklyClosedWeekdays: [1],
      confirmationNote: '月曜休館（東京都現代美術館）',
    },
  },
  '2121-design-sight': {
    sourceHint: 'https://www.2121designsight.jp/en/',
    visitSchedule: {
      hoursConfirmed: true,
      weeklyClosedWeekdays: [2],
      confirmationNote: '火曜休館（21_21 DESIGN SIGHT）',
    },
    closurePeriods: [
      {
        startDate: '2026-12-27',
        endDate: '2027-01-03',
        note: {
          'zh-TW': '年末年始休館（21_21 DESIGN SIGHT 官網公告）',
          en: 'New Year closure (per 21_21 DESIGN SIGHT)',
          ja: '年末年始休館（21_21 DESIGN SIGHT 公式）',
        },
      },
    ],
    closureSummary: {
      'zh-TW': '12/27–1/3 年末年始',
      en: 'Dec 27–Jan 3 (New Year)',
      ja: '12/27–1/3 年末年始',
    },
  },
};

function mergeClosureSchedules(
  eventClosures: EventClosureSchedule | undefined,
  template: VenueScheduleTemplate | undefined
): EventClosureSchedule | undefined {
  const periods: EventClosurePeriod[] = [
    ...(template?.closurePeriods ?? []),
    ...(eventClosures?.periods ?? []),
  ];
  if (periods.length === 0) return eventClosures;
  const seen = new Set<string>();
  const deduped = periods.filter(period => {
    const key = `${period.startDate}:${period.endDate}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return {
    periods: deduped,
    summary: eventClosures?.summary ?? template?.closureSummary,
  };
}

function asCatalogRecord(data: unknown): Record<string, unknown> | undefined {
  return data && typeof data === 'object' && !Array.isArray(data)
    ? (data as Record<string, unknown>)
    : undefined;
}

/**
 * Merges venue templates into exhibition `data` for fixtures and collectors.
 * Non-exhibition rows are returned unchanged.
 */
export function applyVenueScheduleToCatalogData(
  data: unknown,
  sourceKey: string | undefined
): Record<string, unknown> | undefined {
  const record = asCatalogRecord(data);
  if (!record || record.kind !== 'exhibition') return record;

  const key = (typeof record.source === 'string' && record.source.trim()) ||
    sourceKey?.trim() ||
    '';
  const template = key ? VENUE_SCHEDULE_BY_SOURCE[key] : undefined;
  if (!template) return record;

  const eventClosures = parseEventClosureSchedule(record.closures);
  const mergedClosures = mergeClosureSchedules(eventClosures, template);
  const next: Record<string, unknown> = {
    ...record,
    visitSchedule: template.visitSchedule,
  };
  if (mergedClosures) {
    next.closures = mergedClosures;
  }
  if (template.visitSchedule.hoursConfirmed) {
    next.summaryOnly = false;
  }
  return next;
}

export function resolveCatalogVisitSchedule(
  data: Record<string, unknown> | undefined
): CatalogVisitSchedule | undefined {
  if (!data?.visitSchedule || typeof data.visitSchedule !== 'object') {
    return undefined;
  }
  const row = data.visitSchedule as Record<string, unknown>;
  if (row.hoursConfirmed !== true) return undefined;
  const weekly = Array.isArray(row.weeklyClosedWeekdays)
    ? row.weeklyClosedWeekdays.filter(
        (value): value is number =>
          typeof value === 'number' && value >= 0 && value <= 6
      )
    : undefined;
  return {
    hoursConfirmed: true,
    weeklyClosedWeekdays:
      weekly && weekly.length > 0 ? [...new Set(weekly)].sort() : undefined,
    confirmationNote:
      typeof row.confirmationNote === 'string'
        ? row.confirmationNote
        : undefined,
  };
}