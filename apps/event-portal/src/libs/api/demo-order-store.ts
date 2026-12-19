import type { EventStackOrder, EventStackTicket } from '@nx-playground/api-client/event-stack';
import { loadFixtureEvents } from '@nx-playground/api-fixtures';

import { paymentMethodFromData } from './map-event-stack-order';

import type { Bill, OrderItem } from '@/types';

const STORAGE_KEY = 'nx-labelled-demo-orders-v1';

export type DemoOrderSnapshot = {
  order: EventStackOrder;
  tickets: EventStackTicket[];
};

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function readAll(): Record<string, DemoOrderSnapshot> {
  if (!canUseStorage()) return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, DemoOrderSnapshot>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(rows: Record<string, DemoOrderSnapshot>) {
  if (!canUseStorage()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
}

export function saveDemoOrderSnapshot(snapshot: DemoOrderSnapshot) {
  if (!snapshot.order?.id) return;
  const rows = readAll();
  rows[snapshot.order.id] = snapshot;
  writeAll(rows);
}

export function readDemoOrderSnapshot(
  orderId: string
): DemoOrderSnapshot | null {
  if (!orderId) return null;
  return readAll()[orderId] ?? null;
}

export function readDemoTicket(ticketId: string): EventStackTicket | null {
  if (!ticketId) return null;
  for (const snapshot of Object.values(readAll())) {
    const ticket = snapshot.tickets.find(item => item.id === ticketId);
    if (ticket) return ticket;
  }
  return null;
}

export function listDemoOrders(userId?: string): EventStackOrder[] {
  return Object.values(readAll())
    .map(snapshot => snapshot.order)
    .filter(order => !userId || order.userId === userId);
}

function fixtureTicket(
  eventId: string,
  ticketTypeId: string
): { name: string; price: number } | null {
  const event = loadFixtureEvents().find(row => row.id === eventId);
  const data = event?.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const sessions = (data as { sessions?: unknown }).sessions;
  if (!Array.isArray(sessions)) return null;
  for (const session of sessions) {
    if (!session || typeof session !== 'object') continue;
    const tickets = (session as { tickets?: unknown }).tickets;
    if (!Array.isArray(tickets)) continue;
    for (const ticket of tickets) {
      if (!ticket || typeof ticket !== 'object') continue;
      const row = ticket as { id?: unknown; name?: unknown; price?: unknown };
      if (row.id !== ticketTypeId) continue;
      return {
        name: typeof row.name === 'string' && row.name.trim() ? row.name : ticketTypeId,
        price: typeof row.price === 'number' ? row.price : 0,
      };
    }
  }
  return null;
}

/** Rebuild the checkout line items after reload; the order API does not return them. */
export function demoOrderItemsFromSnapshot(
  snapshot: DemoOrderSnapshot
): OrderItem[] {
  const sessionId =
    typeof snapshot.order.data.sessionId === 'string'
      ? snapshot.order.data.sessionId
      : '';
  return snapshot.tickets.map((ticket, index) => {
    const fixture = fixtureTicket(snapshot.order.eventId, ticket.type);
    const unitPrice = fixture?.price ?? 0;
    return {
      id: `${snapshot.order.id}-item-${ticket.type}-${index + 1}`,
      orderId: snapshot.order.id,
      eventId: snapshot.order.eventId,
      sessionId,
      ticketTypeId: ticket.type,
      ticketTypeName: fixture?.name ?? ticket.type,
      quantity: 1,
      unitPrice,
      totalPrice: unitPrice,
      status: ticket.status === 'cancelled' ? 'cancelled' : 'issued',
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
      ticketId: ticket.id,
    };
  });
}

/** Rebuild the demo bill that checkout cached only until the next reload. */
export function demoBillFromSnapshot(snapshot: DemoOrderSnapshot): Bill {
  const paymentMethod = paymentMethodFromData(snapshot.order.data);
  const amount = Number(snapshot.order.data.totalAmount ?? 0) || 0;
  const created = Date.parse(snapshot.order.createdAt);
  const dueDate = new Date(
    (Number.isNaN(created) ? Date.now() : created) + 24 * 60 * 60 * 1000
  ).toISOString();
  return {
    id: `bill-${snapshot.order.id}`,
    orderId: snapshot.order.id,
    eventId: snapshot.order.eventId,
    userId: snapshot.order.userId,
    amount,
    status: 'paid',
    paymentMethod,
    dueDate,
    createdAt: snapshot.order.createdAt,
    updatedAt: snapshot.order.updatedAt,
    paidAt: snapshot.order.createdAt,
  };
}
