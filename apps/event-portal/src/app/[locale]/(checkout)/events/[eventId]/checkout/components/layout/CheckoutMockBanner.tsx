'use client';

import { checkoutPresentationMode } from '@/libs/catalog/checkout-presentation';
import { isExternalExhibitionEventId } from '@/libs/catalog/event-origin';
import { useEvent } from '@/libs/api/hooks';
import { demoCopy } from '@/libs/i18n/demo-copy';
import { useCheckoutStore } from '@/stores/checkoutStore';

export function CheckoutMockBanner({
  eventId,
  locale,
}: {
  eventId: string;
  locale: string;
}) {
  const copy = demoCopy(locale);
  const { data: event } = useEvent(eventId);
  const selectedSession = useCheckoutStore(state => state.selectedSession);

  const externalMode = Boolean(
    event && isExternalExhibitionEventId(event.id)
  );
  const mode =
    event && !externalMode
      ? checkoutPresentationMode(event, selectedSession)
      : 'register';

  const title = externalMode
    ? copy.checkoutExternalTitle
    : mode === 'waitlist'
      ? copy.notifyWaitlistTitle
      : mode === 'notify'
        ? copy.notifyOnSaleTitle
        : copy.checkoutBannerTitle;
  const body = externalMode
    ? copy.checkoutExternalLead
    : mode === 'waitlist'
      ? copy.notifyWaitlistBody
      : mode === 'notify'
        ? copy.notifyOnSaleBody
        : copy.checkoutBannerBody;

  return (
    <>
      <strong className='font-semibold'>{title}</strong>
      <span className='mx-1'>—</span>
      {body}
    </>
  );
}
