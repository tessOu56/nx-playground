import eventsSeed from './events.json';
import ordersSeed from './orders.json';
import usersSeed from './users.json';

import {
  isLineAttendeeUserId,
  stubLineAttendeeUser,
} from './attendee-user-id';
import { DEMO_USER_ID } from './types';
import { applyOrderCancellation } from './write-path/cancel-order';
import type { CancelOrderCommand } from './write-path/cancel-order';

import { ticketIsValidForCheckIn, ticketSpecsFromOrderData } from './ticket';
import { readOrderVersion } from './write-path/order-version';

import { applyVenueScheduleToCatalogData } from './catalog/venue-schedules';

import type {
  CreateEventInput,
  CreateOrderInput,
  EventListResponse,
  EventRecord,
  ExhibitionRegion,
  OrderListResponse,
  OrderRecord,
  TicketRecord,
  UserRecord,
} from './types';

function nowIso(): string {
  return new Date().toISOString();
}

function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function asExhibitionRegion(value: unknown): ExhibitionRegion | undefined {
  return value === 'TAIPEI' || value === 'TOKYO' ? value : undefined;
}

export function loadFixtureEvents(): EventRecord[] {
  const stamped = nowIso();
  return eventsSeed.events.map(event => {
    const data = event.data
      ? applyVenueScheduleToCatalogData(event.data, event.source)
      : event.data;
    return {
      ...event,
      data: data ?? event.data,
      region: asExhibitionRegion(event.region),
      createdAt: stamped,
      updatedAt: stamped,
    };
  });
}

export function loadFixtureUsers(): UserRecord[] {
  return usersSeed.users as UserRecord[];
}

function loadFixtureOrders(): OrderRecord[] {
  const stamped = nowIso();
  return (
    ordersSeed.orders as Array<
      Omit<OrderRecord, 'createdAt' | 'updatedAt'>
    >
  ).map(order => ({
    ...order,
    createdAt: stamped,
    updatedAt: stamped,
  }));
}

export class EventStackStore {
  events = new Map<string, EventRecord>();
  users = new Map<string, UserRecord>();
  orders = new Map<string, OrderRecord>();
  tickets = new Map<string, TicketRecord>();

  constructor() {
    for (const user of loadFixtureUsers()) {
      this.users.set(user.id, user);
    }
    for (const event of loadFixtureEvents()) {
      this.events.set(event.id, event);
    }
    for (const order of loadFixtureOrders()) {
      this.orders.set(order.id, order);
      if (order.status === 'confirmed') {
        this.issueTicketsForOrder(order);
      }
    }
  }

  private issueTicketsForOrder(order: OrderRecord): void {
    const existing = this.listTicketsByOrder(order.id);
    if (existing.length > 0) return;
    const stamped = nowIso();
    for (const spec of ticketSpecsFromOrderData(order.data ?? {})) {
      for (let i = 0; i < spec.quantity; i += 1) {
        const ticket: TicketRecord = {
          id: newId('ticket'),
          orderId: order.id,
          eventId: order.eventId,
          type: spec.type,
          status: 'issued',
          createdAt: stamped,
          updatedAt: stamped,
        };
        this.tickets.set(ticket.id, ticket);
      }
    }
  }

  listEvents(query: {
    status?: string;
    region?: string;
    page?: number;
    limit?: number;
  }): EventListResponse {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    let items = [...this.events.values()].sort((a, b) =>
      a.createdAt < b.createdAt ? 1 : -1
    );
    if (query.status) {
      items = items.filter(event => event.status === query.status);
    }
    if (query.region) {
      items = items.filter(event => event.region === query.region);
    }
    const total = items.length;
    const start = (page - 1) * limit;
    return {
      items: items.slice(start, start + limit),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  getEvent(id: string): EventRecord | undefined {
    return this.events.get(id);
  }

  createEvent(input: CreateEventInput): EventRecord {
    const stamped = nowIso();
    const event: EventRecord = {
      id: newId('event'),
      title: input.title,
      description: input.description,
      location: input.location,
      startDate: input.startDate,
      endDate: input.endDate,
      maxAttendees: input.maxAttendees,
      status: input.status ?? 'draft',
      formId: input.formId,
      data: input.data,
      region: input.region,
      timezone: input.timezone,
      source: input.source,
      sourceUrl: input.sourceUrl,
      externalId: input.externalId,
      contentHash: input.contentHash,
      tags: input.tags ?? [],
      priceText: input.priceText,
      lastSeenAt: input.lastSeenAt,
      createdAt: stamped,
      updatedAt: stamped,
    };
    this.events.set(event.id, event);
    return event;
  }

  updateEvent(
    id: string,
    input: Partial<CreateEventInput>
  ): EventRecord | undefined {
    const existing = this.events.get(id);
    if (!existing) return undefined;
    const updated: EventRecord = {
      ...existing,
      ...input,
      updatedAt: nowIso(),
    };
    this.events.set(id, updated);
    return updated;
  }

  deleteEvent(id: string): boolean {
    return this.events.delete(id);
  }

  listOrders(query: {
    userId?: string;
    page?: number;
    limit?: number;
  }): OrderListResponse {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    let items = [...this.orders.values()].sort((a, b) =>
      a.createdAt < b.createdAt ? 1 : -1
    );
    if (query.userId) {
      items = items.filter(order => order.userId === query.userId);
    }
    const total = items.length;
    const start = (page - 1) * limit;
    return {
      items: items.slice(start, start + limit),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  createOrder(
    input: CreateOrderInput
  ): OrderRecord | { error: string } {
    if (!this.events.has(input.eventId)) {
      return { error: `Event ${input.eventId} not found` };
    }
    const userId = input.userId ?? DEMO_USER_ID;
    if (!this.users.has(userId) && isLineAttendeeUserId(userId)) {
      this.users.set(userId, stubLineAttendeeUser(userId));
    }
    if (!this.users.has(userId)) {
      return { error: `User ${userId} not found` };
    }
    const stamped = nowIso();
    const order: OrderRecord = {
      id: newId('order'),
      eventId: input.eventId,
      userId,
      status: input.status ?? 'pending',
      data: { ...(input.data ?? {}), version: 1 },
      createdAt: stamped,
      updatedAt: stamped,
    };
    this.orders.set(order.id, order);
    if (input.issueTickets) {
      const confirmed = this.confirmOrder(order.id);
      if (!confirmed) return { error: `Order ${order.id} could not be confirmed` };
      return confirmed;
    }
    return order;
  }

  getOrder(id: string): OrderRecord | undefined {
    return this.orders.get(id);
  }

  confirmOrder(id: string): OrderRecord | undefined {
    const existing = this.orders.get(id);
    if (!existing) return undefined;
    if (existing.status === 'confirmed') return existing;
    const stamped = nowIso();
    const nextVersion = readOrderVersion(existing.data ?? {}) + 1;
    const updated = {
      ...existing,
      status: 'confirmed',
      data: { ...existing.data, version: nextVersion },
      updatedAt: stamped,
    };
    this.orders.set(id, updated);
    for (const spec of ticketSpecsFromOrderData(existing.data ?? {})) {
      for (let i = 0; i < spec.quantity; i += 1) {
        const ticket: TicketRecord = {
          id: newId('ticket'),
          orderId: existing.id,
          eventId: existing.eventId,
          type: spec.type,
          status: 'issued',
          createdAt: stamped,
          updatedAt: stamped,
        };
        this.tickets.set(ticket.id, ticket);
      }
    }
    return updated;
  }

  cancelOrder(
    id: string,
    command: CancelOrderCommand
  ):
    | OrderRecord
    | { error: 'not_found' }
    | {
        error: 'state_conflict';
        currentStatus: string;
        allowedTransitions: string[];
      }
    | {
        error: 'version_conflict';
        currentVersion: number;
        expectedVersion: number;
      } {
    const existing = this.orders.get(id);
    if (!existing) {
      return { error: 'not_found' };
    }
    const stamped = nowIso();
    const result = applyOrderCancellation(existing, command, stamped);
    if (result.kind === 'state_conflict') {
      return {
        error: 'state_conflict',
        currentStatus: result.currentStatus,
        allowedTransitions: result.allowedTransitions,
      };
    }
    if (result.kind === 'version_conflict') {
      return {
        error: 'version_conflict',
        currentVersion: result.currentVersion,
        expectedVersion: result.expectedVersion,
      };
    }
    if (result.kind !== 'success') {
      return {
        error: 'state_conflict',
        currentStatus: existing.status,
        allowedTransitions: [],
      };
    }
    this.orders.set(id, result.order);
    for (const ticket of this.listTicketsByOrder(id)) {
      if (ticket.status === 'issued') {
        this.tickets.set(ticket.id, {
          ...ticket,
          status: 'cancelled',
          updatedAt: stamped,
        });
      }
    }
    return result.order;
  }

  listTicketsByOrder(orderId: string): TicketRecord[] {
    return [...this.tickets.values()]
      .filter(ticket => ticket.orderId === orderId)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }

  getTicket(id: string): TicketRecord | undefined {
    return this.tickets.get(id);
  }

  verifyTicket(id: string):
    | {
        ticket: TicketRecord;
        event: EventRecord;
        order: OrderRecord;
        isValid: boolean;
        verificationTime: string;
      }
    | undefined {
    const ticket = this.tickets.get(id);
    if (!ticket) return undefined;
    const order = this.orders.get(ticket.orderId);
    const event = this.events.get(ticket.eventId);
    if (!order || !event) return undefined;
    return {
      ticket,
      event,
      order,
      isValid: ticketIsValidForCheckIn(ticket, order.status),
      verificationTime: nowIso(),
    };
  }

  checkInTicket(
    id: string
  ): TicketRecord | { error: string } | undefined {
    const ticket = this.tickets.get(id);
    if (!ticket) return undefined;
    const order = this.orders.get(ticket.orderId);
    if (!order || !ticketIsValidForCheckIn(ticket, order.status)) {
      return { error: `Ticket ${id} cannot be checked in` };
    }
    const stamped = nowIso();
    const updated: TicketRecord = {
      ...ticket,
      status: 'used',
      checkedInAt: stamped,
      updatedAt: stamped,
    };
    this.tickets.set(id, updated);
    return updated;
  }
}