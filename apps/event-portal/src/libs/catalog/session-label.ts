import { regionTimeZone } from '@/libs/api/event-stack-map';

const WEEKDAY_CLASS_ZH = /週[一二三四五六日]班/;

const WEEKDAY_SHORT_ZH = [
  '週日',
  '週一',
  '週二',
  '週三',
  '週四',
  '週五',
  '週六',
] as const;

const WEEKDAY_SHORT_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const WEEKDAY_SHORT_JA = ['日', '月', '火', '水', '木', '金', '土'];

function weekdayIndexForIsoDate(isoDate: string, timeZone: string): number | null {
  const parsed = new Date(`${isoDate}T12:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
  }).formatToParts(parsed);
  const token = parts.find(part => part.type === 'weekday')?.value ?? '';
  const map: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return map[token] ?? null;
}

function weekdayClassLabel(weekdayIndex: number, locale: string): string {
  if (locale === 'en') {
    return `${WEEKDAY_SHORT_EN[weekdayIndex]} class`;
  }
  if (locale === 'ja') {
    return `週${WEEKDAY_SHORT_JA[weekdayIndex]}クラス`;
  }
  return `${WEEKDAY_SHORT_ZH[weekdayIndex]}班`;
}

/**
 * Aligns workshop 「週X班」 labels with the calendar date in the event timezone.
 */
export function resolveSessionDisplayName(
  session: { name: string; date: string },
  locale: string,
  timeZone: string
): string {
  const trimmed = session.name.trim();
  if (!WEEKDAY_CLASS_ZH.test(trimmed)) return session.name;
  const index = weekdayIndexForIsoDate(session.date, timeZone);
  if (index === null) return session.name;
  return weekdayClassLabel(index, locale);
}

export function sessionDisplayNameForEvent(
  session: { name: string; date: string },
  locale: string,
  region: 'TAIPEI' | 'TOKYO' | undefined,
  timezone?: string
): string {
  const timeZone = regionTimeZone(region, timezone);
  return resolveSessionDisplayName(session, locale, timeZone);
}