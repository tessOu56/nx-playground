import {
  resolveSessionTicketSaleState,
  sessionAllowsNotifySignup,
  sessionAllowsPurchase,
  type SessionTicketSaleState,
} from '@nx-playground/api-fixtures';

import { isMetalcraftDemoEventId } from '@/libs/catalog/event-origin';
import type { Event, Session } from '@/types';

export type { SessionTicketSaleState };

export function sessionTicketSaleState(
  event: Pick<Event, 'tags' | 'status' | 'date'>,
  session: Session,
  options?: { saleEnded?: boolean; eventEnded?: boolean }
): SessionTicketSaleState {
  if (session.saleState) {
    return session.saleState;
  }
  return resolveSessionTicketSaleState({
    tags: event.tags,
    session: { id: session.id },
    tickets: session.tickets as unknown as Array<Record<string, unknown>>,
    saleEnded: options?.saleEnded,
    eventEnded: options?.eventEnded,
  });
}

export function eventSessionSaleState(
  event: Event,
  session: Session
): SessionTicketSaleState {
  if (session.saleState) {
    return session.saleState;
  }
  const eventEnded = event.status === 'completed';
  const saleEnded = event.status === 'completed';
  return sessionTicketSaleState(event, session, { eventEnded, saleEnded });
}

export { sessionAllowsNotifySignup, sessionAllowsPurchase };

export function eventSupportsRegistrationFlow(event: Event): boolean {
  if (!isMetalcraftDemoEventId(event.id)) return false;
  return (
    event.sessions?.some(session => {
      const state = eventSessionSaleState(event, session);
      return sessionAllowsPurchase(state) || sessionAllowsNotifySignup(state);
    }) ?? false
  );
}

/** All registration-capable sessions are notify / waitlist only (no purchasable inventory). */
export function eventRegistrationIsNotifyOnly(event: Event): boolean {
  if (!eventSupportsRegistrationFlow(event)) return false;
  const sessions = event.sessions ?? [];
  if (sessions.length === 0) return false;
  return sessions.every(session => {
    const state = eventSessionSaleState(event, session);
    return (
      sessionAllowsNotifySignup(state) && !sessionAllowsPurchase(state)
    );
  });
}