'use client';

import {
  eventRegistrationIsNotifyOnly,
  eventSessionSaleState,
  sessionAllowsNotifySignup,
} from '@/libs/catalog/session-sale';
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

  const notifyOnlyEvent = eventRegistrationIsNotifyOnly(event);
  const selected = event.sessions?.find(session => session.id === selectedSession);
  const selectedNotify =
    selected != null &&
    sessionAllowsNotifySignup(eventSessionSaleState(event, selected));

  const notifyMode = notifyOnlyEvent || selectedNotify;

  if (notifyMode) {
    return (
      <>
        <h1
          className='text-3xl font-bold text-gray-900 mb-2'
          data-testid='checkout-intro-title'
        >
          {copy.notifyOnSaleTitle}
        </h1>
        <p className='text-gray-600' data-testid='checkout-intro-lead'>
          {copy.notifyOnSaleBody}
        </p>
      </>
    );
  }

  return (
    <>
      <h1
        className='text-3xl font-bold text-gray-900 mb-2'
        data-testid='checkout-intro-title'
      >
        {copy.checkoutTitle}
      </h1>
      <p className='text-gray-600' data-testid='checkout-intro-lead'>
        {copy.checkoutLead}
      </p>
    </>
  );
}