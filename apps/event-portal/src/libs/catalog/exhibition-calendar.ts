export type ExhibitionCalendarEvent = {
  id: string;
  title: string;
  date: string;
  endsAt?: string;
  location?: string;
  sourceUrl?: string;
};

function isoDateOnly(value: string): string | null {
  const trimmed = value.trim();
  const day = trimmed.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null;
}

function compactDate(isoDate: string): string {
  return isoDate.replaceAll('-', '');
}

/** ICS all-day DTEND is exclusive, so the stored end date moves forward one day. */
export function nextCalendarDay(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  return next.toISOString().slice(0, 10);
}

function escapeIcsText(value: string): string {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll('\n', '\\n')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,');
}

export function exhibitionCalendarRange(event: ExhibitionCalendarEvent): {
  start: string;
  endExclusive: string;
} | null {
  const start = isoDateOnly(event.date);
  if (!start) return null;
  const end = isoDateOnly(event.endsAt ?? '') ?? start;
  const lastDay = end >= start ? end : start;
  return { start, endExclusive: nextCalendarDay(lastDay) };
}

export function exhibitionCalendarFile(event: ExhibitionCalendarEvent): {
  filename: string;
  body: string;
} | null {
  const range = exhibitionCalendarRange(event);
  if (!range) return null;
  const description = event.sourceUrl
    ? `Confirm hours on the official page: ${event.sourceUrl}`
    : 'Confirm hours on the official page before you visit.';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//nx-event-portal//exhibition//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${escapeIcsText(event.id)}@nx-event-portal`,
    `DTSTAMP:${compactDate(range.start)}T000000Z`,
    `DTSTART;VALUE=DATE:${compactDate(range.start)}`,
    `DTEND;VALUE=DATE:${compactDate(range.endExclusive)}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    event.location ? `LOCATION:${escapeIcsText(event.location)}` : '',
    `DESCRIPTION:${escapeIcsText(description)}`,
    event.sourceUrl ? `URL:${event.sourceUrl}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);
  const safeId = event.id.replaceAll(/[^a-zA-Z0-9_-]/g, '') || 'exhibition';
  return {
    filename: `${safeId}.ics`,
    body: `${lines.join('\r\n')}\r\n`,
  };
}
