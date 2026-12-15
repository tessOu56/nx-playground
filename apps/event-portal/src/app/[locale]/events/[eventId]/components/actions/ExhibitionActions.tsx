import Link from 'next/link';

import { ExhibitionShareButton } from '@/components/line/ExhibitionShareButton';
import { LineOfficialCta } from '@/components/line/LineOfficialCta';
import { eventListKind } from '@/libs/api/event-stack-map';
import { demoCopy } from '@/libs/i18n/demo-copy';
import { withLocale } from '@/libs/i18n/localeRoutes';
import type { EventDetail } from '@/types';

function isMetalcraftOwned(event: EventDetail): boolean {
  const organizer = event.organizerName ?? '';
  return organizer.includes('Metalcraft') || organizer.includes('Plinth');
}

export function ExhibitionActions({
  event,
  locale,
}: {
  event: EventDetail;
  locale: string;
}) {
  const copy = demoCopy(locale);
  const kind = eventListKind(event);
  const ended = kind === 'completed' || kind === 'sale_ended';
  const owned = isMetalcraftOwned(event);
  const registerHref = withLocale(`/events/${event.id}/checkout`, locale);

  return (
    <div
      className='rounded-xl border border-border bg-card p-5 shadow-sm'
      aria-label={copy.step3Title}
    >
      <h2 className='text-base font-semibold tracking-tight text-foreground'>
        {ended ? copy.endedNotice : owned ? copy.registerCtaTitle : copy.step3Title}
      </h2>
      <p className='mt-1 text-sm leading-6 text-muted-foreground'>
        {ended
          ? copy.endedNoticeHint
          : owned
            ? copy.registerCtaHint
            : event.sourceUrl
              ? copy.officialSourceHint
              : copy.lineChatHint}
      </p>
      <div className='mt-4 space-y-3'>
        {!ended && owned ? (
          <Link
            href={registerHref}
            className='inline-flex w-full items-center justify-center rounded-md bg-foreground px-4 py-2.5 text-sm font-medium text-background hover:opacity-90'
          >
            {copy.registerCtaButton}
          </Link>
        ) : null}
        {event.sourceUrl ? (
          <a
            href={event.sourceUrl}
            target='_blank'
            rel='noopener noreferrer'
            className='inline-flex w-full items-center justify-center rounded-md border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted'
            aria-label={`${copy.officialSource}（${copy.externalLink}）`}
          >
            {copy.officialSource}
          </a>
        ) : null}
        <ExhibitionShareButton
          locale={locale}
          eventId={event.id}
          title={event.title}
        />
        <LineOfficialCta locale={locale} variant='panel' />
      </div>
      {event.sample ? (
        <p className='mt-4 text-xs leading-5 text-amber-900'>{copy.sampleHint}</p>
      ) : null}
      {!owned && !ended ? (
        <p className='mt-4 text-xs leading-5 text-muted-foreground'>
          {copy.marketEventHint}
        </p>
      ) : null}
    </div>
  );
}