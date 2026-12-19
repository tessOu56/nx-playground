'use client';

import { checkoutPresentationMode } from '@/libs/catalog/checkout-presentation';
import { isExternalExhibitionEventId } from '@/libs/catalog/event-origin';
import { useEvent } from '@/libs/api/hooks';
import { demoCopy } from '@/libs/i18n/demo-copy';
import { useCheckoutStore } from '@/stores/checkoutStore';

export function CheckoutPageIntro({
  eventId,
  locale,
}: {
  eventId: string;
  locale: string;
}) {
  const copy = demoCopy(locale);
  const { data: event } = useEvent(eventId);
  const selectedSession = useCheckoutStore(state => state.selectedSession);

  if (!event) {
    return (
      <>
        <h1 className='text-3xl font-bold text-gray-900 mb-2'>
          {copy.checkoutTitle}
        </h1>
        <p className='text-gray-600'>{copy.checkoutLead}</p>
      </>
    );
  }

  if (isExternalExhibitionEventId(event.id)) {
    return (
      <>
        <h1
          className='text-3xl font-bold text-gray-900 mb-2'
          data-testid='checkout-intro-title'
        >
          {copy.checkoutExternalTitle}
        </h1>
        <p className='text-gray-600' data-testid='checkout-intro-lead'>
          {copy.checkoutExternalLead}
        </p>
      </>
    );
  }

  const mode = checkoutPresentationMode(event, selectedSession);
  const title =
    mode === 'waitlist'
      ? copy.notifyWaitlistTitle
      : mode === 'notify'
        ? copy.notifyOnSaleTitle
        : copy.checkoutTitle;
  const lead =
    mode === 'waitlist'
      ? copy.notifyWaitlistBody
      : mode === 'notify'
        ? copy.notifyOnSaleBody
        : copy.checkoutLead;

  return (
    <>
      <h1
        className='text-3xl font-bold text-gray-900 mb-2'
        data-testid='checkout-intro-title'
      >
        {title}
      </h1>
      <p className='text-gray-600' data-testid='checkout-intro-lead'>
        {lead}
      </p>
    </>
  );
}
