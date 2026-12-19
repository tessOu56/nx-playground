'use client';

import {
  eventRegistrationIsNotifyOnly,
  eventSessionSaleState,
  sessionAllowsNotifySignup,
} from '@/libs/catalog/session-sale';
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

  const notifyMode = (() => {
    if (!event) return false;
    if (eventRegistrationIsNotifyOnly(event)) return true;
    const selected = event.sessions?.find(
      session => session.id === selectedSession
    );
    if (!selected) return false;
    return sessionAllowsNotifySignup(eventSessionSaleState(event, selected));
  })();

  const title = notifyMode ? copy.notifyOnSaleTitle : copy.checkoutBannerTitle;
  const body = notifyMode ? copy.notifyOnSaleBody : copy.checkoutBannerBody;

  return (
    <>
      <strong className='font-semibold'>{title}</strong>
      <span className='mx-1'>—</span>
      {body}
    </>
  );
}