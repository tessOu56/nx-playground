export const SESSION_TICKET_SALE_STATES = [
  'not_on_sale',
  'on_sale',
  'sold_out_waitlist',
  'closed',
] as const;

export type SessionTicketSaleState = (typeof SESSION_TICKET_SALE_STATES)[number];

export type CatalogTicketRecord = Record<string, unknown>;

export type ResolveSessionSaleStateInput = {
  tags?: readonly string[];
  session?: Record<string, unknown>;
  tickets?: CatalogTicketRecord[];
  /** Event / catalog sale window ended */
  saleEnded?: boolean;
  /** Event run has finished */
  eventEnded?: boolean;
  now?: Date;
};

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function isSaleState(value: unknown): value is SessionTicketSaleState {
  return (
    typeof value === 'string' &&
    (SESSION_TICKET_SALE_STATES as readonly string[]).includes(value)
  );
}

function ticketIsWaitlist(ticket: CatalogTicketRecord): boolean {
  return ticket.waitlist === true || ticket.intent === 'waitlist';
}

function ticketPurchaseable(
  ticket: CatalogTicketRecord,
  now: Date
): boolean {
  if (ticketIsWaitlist(ticket)) return false;
  const status = asString(ticket.status);
  if (status === 'stopped' || status === 'sold_out') return false;
  const available = Number(ticket.availableQuantity ?? 0);
  if (!Number.isFinite(available) || available <= 0) return false;
  const saleEnd = asString(ticket.saleEndTime);
  if (saleEnd && new Date(saleEnd) <= now) return false;
  return status === 'selling' || status === undefined;
}

export function resolveSessionTicketSaleState(
  input: ResolveSessionSaleStateInput
): SessionTicketSaleState {
  const sessionState = input.session ? input.session.saleState : undefined;
  if (isSaleState(sessionState)) {
    if (input.eventEnded || input.saleEnded) return 'closed';
    return sessionState;
  }

  const tags = input.tags ?? [];
  const tickets = input.tickets ?? [];
  const now = input.now ?? new Date();

  if (input.eventEnded || input.saleEnded) return 'closed';

  if (tags.includes('tickets-pending') && tickets.length === 0) {
    return 'not_on_sale';
  }

  const waitlistTicket = tickets.find(ticketIsWaitlist);
  if (waitlistTicket) {
    const soldOut =
      asString(waitlistTicket.status) === 'sold_out' ||
      Number(waitlistTicket.availableQuantity ?? 0) <= 0;
    if (soldOut || tickets.every(t => !ticketPurchaseable(t, now))) {
      return 'sold_out_waitlist';
    }
  }

  if (tickets.some(ticket => ticketPurchaseable(ticket, now))) {
    return 'on_sale';
  }

  if (tags.includes('tickets-pending')) {
    return 'not_on_sale';
  }

  if (
    tickets.length === 0 ||
    tickets.every(
      ticket =>
        asString(ticket.status) === 'stopped' ||
        asString(ticket.status) === 'sold_out'
    )
  ) {
    return 'closed';
  }

  return 'closed';
}

export function sessionAllowsPurchase(state: SessionTicketSaleState): boolean {
  return state === 'on_sale';
}

export function sessionAllowsNotifySignup(
  state: SessionTicketSaleState
): boolean {
  return state === 'not_on_sale' || state === 'sold_out_waitlist';
}