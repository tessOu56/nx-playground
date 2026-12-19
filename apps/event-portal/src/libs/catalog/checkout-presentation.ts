import {
  eventRegistrationIsNotifyOnly,
  eventSessionSaleState,
  sessionAllowsNotifySignup,
  sessionAllowsPurchase,
} from '@/libs/catalog/session-sale';
import type { Event } from '@/types';

export type CheckoutPresentationMode = 'register' | 'waitlist' | 'notify';

export function checkoutPresentationMode(
  event: Event,
  selectedSessionId: string | null
): CheckoutPresentationMode {
  const selected = event.sessions?.find(
    session => session.id === selectedSessionId
  );
  if (selected) {
    const state = eventSessionSaleState(event, selected);
    if (state === 'sold_out_waitlist') return 'waitlist';
    if (sessionAllowsNotifySignup(state) && !sessionAllowsPurchase(state)) {
      return 'notify';
    }
    return 'register';
  }

  if (!eventRegistrationIsNotifyOnly(event)) return 'register';

  const sessions = event.sessions ?? [];
  const waitlistOnly =
    sessions.length > 0 &&
    sessions.every(
      session => eventSessionSaleState(event, session) === 'sold_out_waitlist'
    );
  return waitlistOnly ? 'waitlist' : 'notify';
}
