import type { EventStackOrder, EventStackTicket } from '@nx-playground/api-client/event-stack';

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
