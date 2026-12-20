import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type {
  EventStackOrder,
  EventStackTicket,
} from '@nx-playground/api-client/event-stack';

import type { DemoOrderSnapshot } from './demo-order-store';
import { loadDemoOrderItems } from './load-demo-order-items';

const order: EventStackOrder = {
  id: 'order_demo_lookup',
  eventId: 'event_mc_riverside_fair',
  userId: 'user_demo',
  status: 'confirmed',
  data: {
    sessionId: 'event_mc_riverside_fair-session',
    tickets: { 'event_mc_riverside_fair-ticket': 1 },
    settlement: 'free',
    totalAmount: 0,
    totalTickets: 1,
  },
  createdAt: '2026-12-20T00:00:00.000Z',
  updatedAt: '2026-12-20T00:00:00.000Z',
};

const ticket: EventStackTicket = {
  id: 'ticket_demo_lookup',
  orderId: order.id,
  eventId: order.eventId,
  type: 'event_mc_riverside_fair-ticket',
  status: 'issued',
  createdAt: order.createdAt,
  updatedAt: order.updatedAt,
};

describe('loadDemoOrderItems', () => {
  it('prefers the browser snapshot and does not call the order API', async () => {
    let remoteCalls = 0;
    const snapshot: DemoOrderSnapshot = { order, tickets: [ticket] };
    const items = await loadDemoOrderItems(order.id, {
      readSnapshot: () => snapshot,
      getOrder: async () => {
        remoteCalls += 1;
        return order;
      },
      listOrderTickets: async () => {
        remoteCalls += 1;
        return { items: [ticket] };
      },
    });
    assert.equal(remoteCalls, 0);
    assert.equal(items.length, 1);
    assert.equal(items[0]?.ticketId, ticket.id);
    assert.equal(items[0]?.ticketTypeName, '免費入場');
    assert.equal(items[0]?.unitPrice, 0);
  });

  it('rebuilds the same free ticket line when the snapshot is missing', async () => {
    const items = await loadDemoOrderItems(order.id, {
      readSnapshot: () => null,
      getOrder: async () => order,
      listOrderTickets: async () => ({ items: [ticket] }),
    });
    assert.equal(items.length, 1);
    assert.equal(items[0]?.orderId, order.id);
    assert.equal(items[0]?.ticketId, ticket.id);
    assert.equal(items[0]?.ticketTypeName, '免費入場');
    assert.equal(items[0]?.status, 'issued');
  });

  it('returns no lines when the demo order has not issued a ticket', async () => {
    const items = await loadDemoOrderItems(order.id, {
      readSnapshot: () => null,
      getOrder: async () => order,
      listOrderTickets: async () => ({ items: [] }),
    });
    assert.deepEqual(items, []);
  });

  it('returns no lines when the demo order cannot be loaded', async () => {
    const items = await loadDemoOrderItems(order.id, {
      readSnapshot: () => null,
      getOrder: async () => {
        throw new Error('order missing');
      },
      listOrderTickets: async () => ({ items: [ticket] }),
    });
    assert.deepEqual(items, []);
  });
});
