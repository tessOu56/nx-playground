import {
  getOrder,
  listOrderTickets,
  type EventStackOrder,
  type EventStackTicket,
} from '@nx-playground/api-client/event-stack';

import {
  demoOrderItemsFromSnapshot,
  readDemoOrderSnapshot,
  type DemoOrderSnapshot,
} from './demo-order-store';

import type { OrderItem } from '@/types';

export type DemoOrderItemSource = {
  readSnapshot?: (orderId: string) => DemoOrderSnapshot | null;
  getOrder?: (orderId: string) => Promise<EventStackOrder>;
  listOrderTickets?: (
    orderId: string
  ) => Promise<{ items: EventStackTicket[] }>;
};

/** Rebuild receipt lines from the browser snapshot, or from the demo order API. */
export async function loadDemoOrderItems(
  orderId: string,
  source: DemoOrderItemSource = {}
): Promise<OrderItem[]> {
  if (!orderId) return [];
  const snapshot = (source.readSnapshot ?? readDemoOrderSnapshot)(orderId);
  if (snapshot) return demoOrderItemsFromSnapshot(snapshot);
  try {
    const [order, tickets] = await Promise.all([
      (source.getOrder ?? getOrder)(orderId),
      (source.listOrderTickets ?? listOrderTickets)(orderId),
    ]);
    if (tickets.items.length === 0) return [];
    return demoOrderItemsFromSnapshot({ order, tickets: tickets.items });
  } catch {
    return [];
  }
}
