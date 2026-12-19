import {
  eventSessionSaleState,
  sessionAllowsPurchase,
  sessionAllowsNotifySignup,
} from '@/libs/catalog/session-sale';

import type { Event, Session } from '@/types';

export type CheckoutScopeState = {
  eventId: string | null;
  selectedSession: string | null;
  selectedTickets: Record<string, number>;
};

export function findSession(
  sessions: Session[] | undefined,
  sessionId: string | null
): Session | undefined {
  if (!sessionId || !sessions?.length) return undefined;
  return sessions.find(session => session.id === sessionId);
}

export function ticketIdsForSession(session: Session | undefined): Set<string> {
  if (!session?.tickets?.length) return new Set();
  return new Set(session.tickets.map(ticket => ticket.id));
}

/** Reset or prune persisted checkout UI when the attendee opens another event. */
export function reconcileCheckoutScope(
  eventId: string,
  sessions: Session[] | undefined,
  state: CheckoutScopeState
): CheckoutScopeState {
  const next: CheckoutScopeState = { ...state, eventId };

  if (state.eventId !== eventId) {
    return {
      eventId,
      selectedSession: null,
      selectedTickets: {},
    };
  }

  const session = findSession(sessions, state.selectedSession);
  if (!state.selectedSession || !session) {
    return {
      eventId,
      selectedSession: null,
      selectedTickets: {},
    };
  }

  const allowed = ticketIdsForSession(session);
  const selectedTickets: Record<string, number> = {};
  for (const [ticketId, quantity] of Object.entries(state.selectedTickets)) {
    if (quantity > 0 && allowed.has(ticketId)) {
      selectedTickets[ticketId] = quantity;
    }
  }

  return {
    eventId,
    selectedSession: state.selectedSession,
    selectedTickets,
  };
}

export function getScopedTicketDetails(
  event: Event,
  selectedSession: string | null,
  selectedTickets: Record<string, number>
): Array<{
  name: string;
  quantity: number;
  price: number;
  currency: 'TWD' | 'JPY';
}> {
  const session = findSession(event.sessions, selectedSession);
  if (!session?.tickets?.length) return [];

  const eventCurrency = event.currency ?? 'TWD';
  return session.tickets
    .filter(ticket => (selectedTickets[ticket.id] ?? 0) > 0)
    .map(ticket => ({
      name: ticket.name,
      quantity: selectedTickets[ticket.id],
      price: ticket.price,
      currency: ticket.currency ?? eventCurrency,
    }));
}

export function getScopedTotalTickets(
  event: Event,
  selectedSession: string | null,
  selectedTickets: Record<string, number>
): number {
  return getScopedTicketDetails(event, selectedSession, selectedTickets).reduce(
    (sum, line) => sum + line.quantity,
    0
  );
}

export function getScopedTotalAmount(
  event: Event,
  selectedSession: string | null,
  selectedTickets: Record<string, number>
): number {
  return getScopedTicketDetails(event, selectedSession, selectedTickets).reduce(
    (sum, line) => sum + line.price * line.quantity,
    0
  );
}

export function sessionHasTicketTypes(session: Session | undefined): boolean {
  return Boolean(session?.tickets && session.tickets.length > 0);
}

export function eventHasAnyTicketTypes(event: Event): boolean {
  return Boolean(
    event.sessions?.some(session => sessionHasTicketTypes(session))
  );
}

export function shouldShowOrderSummary(
  event: Event,
  selectedSession: string | null
): boolean {
  if (!selectedSession) {
    return event.sessions?.some(session => {
      const state = eventSessionSaleState(event, session);
      return sessionAllowsPurchase(state);
    }) ?? false;
  }
  const session = findSession(event.sessions, selectedSession);
  if (!session) return false;
  const state = eventSessionSaleState(event, session);
  if (sessionAllowsNotifySignup(state)) return false;
  return sessionAllowsPurchase(state) && sessionHasTicketTypes(session);
}

export function shouldShowPaymentSection(
  event: Event,
  selectedSession: string | null,
  selectedTickets: Record<string, number> = {}
): boolean {
  if (!shouldShowOrderSummary(event, selectedSession)) return false;
  return getScopedTotalAmount(event, selectedSession, selectedTickets) > 0;
}

export function checkoutRequiresPaymentMethod(
  event: Event,
  selectedSession: string | null,
  selectedTickets: Record<string, number>
): boolean {
  if (!shouldShowOrderSummary(event, selectedSession)) return false;
  return getScopedTotalAmount(event, selectedSession, selectedTickets) > 0;
}