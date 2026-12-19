'use client';

import { exhibitionCalendarFile } from '@/libs/catalog/exhibition-calendar';
import { demoCopy } from '@/libs/i18n/demo-copy';
import type { EventDetail } from '@/types';

export function AddToCalendarButton({
  event,
  locale,
  e2eAnchor = false,
}: {
  event: EventDetail;
  locale: string;
  e2eAnchor?: boolean;
}) {
  const copy = demoCopy(locale);
  const file = exhibitionCalendarFile({
    id: event.id,
    title: event.title,
    date: event.date,
    endsAt: event.endsAt,
    location: event.location,
    sourceUrl: event.sourceUrl,
  });
  if (!file) return null;

  return (
    <button
      type='button'
      className='inline-flex w-full items-center justify-center rounded-md border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted'
      data-testid={e2eAnchor ? 'exhibition-add-calendar' : undefined}
      onClick={() => {
        const blob = new Blob([file.body], { type: 'text/calendar;charset=utf-8' });
        const href = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = href;
        link.download = file.filename;
        link.click();
        URL.revokeObjectURL(href);
      }}
    >
      {copy.addToCalendar}
    </button>
  );
}
