import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  demoBillFromSnapshot,
  demoOrderItemsFromSnapshot,
} from './demo-order-store';

describe('demo order reload snapshot', () => {
  const snapshot = {
    order: {
      id: 'order_demo_reload',
      eventId: 'event_mc_riverside_fair',
      userId: 'user_demo',
      status: 'confirmed',
      data: {
        sessionId: 'event_mc_riverside_fair-session',
        tickets: { 'event_mc_riverside_fair-ticket': 1 },
        paymentMethod: 'cash',
        totalAmount: 0,
        totalTickets: 1,
      },
      createdAt: '2026-12-20T00:00:00.000Z',
      updatedAt: '2026-12-20T00:00:00.000Z',
    },
    tickets: [
      {
        id: 'ticket_demo_reload',
        orderId: 'order_demo_reload',
        eventId: 'event_mc_riverside_fair',
        type: 'event_mc_riverside_fair-ticket',
        status: 'issued',
        createdAt: '2026-12-20T00:00:00.000Z',
        updatedAt: '2026-12-20T00:00:00.000Z',
      },
    ],
  };

  it('restores the free ticket line and an unpaid demo bill', () => {
    const items = demoOrderItemsFromSnapshot(snapshot);
    assert.equal(items.length, 1);
    assert.equal(items[0]?.ticketTypeName, '免費入場');
    assert.equal(items[0]?.ticketId, 'ticket_demo_reload');
    assert.equal(items[0]?.unitPrice, 0);

    const bill = demoBillFromSnapshot(snapshot);
    assert.equal(bill.id, 'bill-order_demo_reload');
    assert.equal(bill.status, 'pending');
    assert.equal(bill.amount, 0);
    assert.equal(bill.paymentMethod, 'cash');
    assert.equal(bill.paidAt, undefined);
  });

  it('keeps a pay-on-site bill pending after reload', () => {
    const bill = demoBillFromSnapshot({
      ...snapshot,
      order: {
        ...snapshot.order,
        data: {
          ...snapshot.order.data,
          totalAmount: 200,
          settlement: 'pay_on_site',
        },
      },
    });
    assert.equal(bill.amount, 200);
    assert.equal(bill.status, 'pending');
    assert.equal(bill.paidAt, undefined);
  });

  it('rebuilds one receipt line per issued ticket', () => {
    const items = demoOrderItemsFromSnapshot({
      ...snapshot,
      tickets: [
        snapshot.tickets[0],
        {
          ...snapshot.tickets[0],
          id: 'ticket_demo_reload_2',
        },
      ],
    });
    assert.equal(items.length, 2);
    assert.deepEqual(
      items.map(item => item.ticketId),
      ['ticket_demo_reload', 'ticket_demo_reload_2']
    );
    assert.equal(items[1]?.ticketTypeName, '免費入場');
    assert.equal(items[1]?.unitPrice, 0);
  });
});
