import Link from 'next/link';

import { ExhibitionDataProvenanceLink } from '@/components/catalog/ExhibitionDataProvenanceLink';
import { AddToCalendarButton } from '@/components/catalog/AddToCalendarButton';
import { ExhibitionShareButton } from '@/components/line/ExhibitionShareButton';
import { LineOfficialCta } from '@/components/line/LineOfficialCta';
import {
  isExternalExhibitionEventId,
  isMetalcraftDemoEventId,
} from '@/libs/catalog/event-origin';
import { eventListKind } from '@/libs/api/event-stack-map';
import { eventRegistrationIsNotifyOnly } from '@/libs/catalog/session-sale';
import { demoCopy } from '@/libs/i18n/demo-copy';
import { withLocale } from '@/libs/i18n/localeRoutes';
import type { EventDetail } from '@/types';

export function ExhibitionActions({
  event,
  locale,
  e2eAnchor = false,
}: {
  event: EventDetail;
  locale: string;
  /** Sticky aside instance — avoids duplicate test ids when actions render twice. */
  e2eAnchor?: boolean;
}) {
  const copy = demoCopy(locale);
  const kind = eventListKind(event);
  const ended = kind === 'completed' || kind === 'sale_ended';
  const isDemo = isMetalcraftDemoEventId(event.id);
  const notifyOnlyRegistration = isDemo && eventRegistrationIsNotifyOnly(event);
  const isExternal = isExternalExhibitionEventId(event.id);
  const registerHref = withLocale(`/events/${event.id}/checkout`, locale);

  return (
    <div
      className='rounded-xl border border-border bg-card p-5 shadow-sm'
      aria-label={copy.step3Title}
      data-testid={e2eAnchor ? 'exhibition-actions' : undefined}
    >
      {isExternal && event.listingSource ? (
        <p
          className='text-xs font-medium text-muted-foreground'
          data-testid={e2eAnchor ? 'exhibition-listing-source' : undefined}
        >
          {copy.catalogSourceLabel(event.listingSource)}
        </p>
      ) : null}
      <h2 className='text-base font-semibold tracking-tight text-foreground'>
        {ended
          ? copy.endedNotice
          : isDemo
            ? notifyOnlyRegistration
              ? copy.notifyOnSaleTitle
              : copy.registerCtaTitle
            : copy.step3Title}
      </h2>
      <p className='mt-1 text-sm leading-6 text-muted-foreground'>
        {ended
          ? copy.endedNoticeHint
          : isDemo
            ? notifyOnlyRegistration
              ? copy.notifyOnSaleBody
              : copy.registerCtaHint
            : isExternal
              ? copy.officialSourceHint
              : copy.lineChatHint}
      </p>
      <div className='mt-4 space-y-3'>
        {!ended && isDemo ? (
          <Link
            href={registerHref}
            className='inline-flex w-full items-center justify-center rounded-md bg-foreground px-4 py-2.5 text-sm font-medium text-background hover:opacity-90'
            data-testid={e2eAnchor ? 'exhibition-register-cta' : undefined}
          >
            {notifyOnlyRegistration
              ? copy.notifyOnSaleButton
              : copy.registerCtaButton}
          </Link>
        ) : null}
        {event.sourceUrl ? (
          <a
            href={event.sourceUrl}
            target='_blank'
            rel='noopener noreferrer'
            className='inline-flex w-full items-center justify-center rounded-md border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted'
            aria-label={`${copy.goToOfficial}（${copy.externalLink}）`}
            data-testid={e2eAnchor ? 'exhibition-go-official' : undefined}
          >
            {copy.goToOfficial}
          </a>
        ) : null}
        <AddToCalendarButton
          event={event}
          locale={locale}
          e2eAnchor={e2eAnchor}
        />
        <ExhibitionShareButton
          locale={locale}
          eventId={event.id}
          title={event.title}
        />
        <LineOfficialCta locale={locale} variant='panel' />
        <ExhibitionDataProvenanceLink
          listingSource={event.listingSource}
          locale={locale}
          eventId={event.id}
          officialUrl={event.sourceUrl}
          dataTestId={
            e2eAnchor ? 'exhibition-data-provenance-link' : undefined
          }
          className='block text-center text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground'
        />
      </div>
      {event.sample ? (
        <p className='mt-4 text-xs leading-5 text-amber-900'>{copy.sampleHint}</p>
      ) : null}
      {isExternal && !ended ? (
        <p className='mt-4 text-xs leading-5 text-muted-foreground'>
          {copy.marketEventHint}
        </p>
      ) : null}
    </div>
  );
}