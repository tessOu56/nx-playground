import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { toPortalOrder } from './map-event-stack-order';

describe('toPortalOrder', () => {
  it('keeps a free registration at total 0 so the receipt can hide payment', () => {
    const order = toPortalOrder({
      id: 'order_free',
      eventId: 'event_mc_riverside_fair',
      userId: 'user_demo',
      status: 'confirmed',
      data: {
        totalAmount: 0,
        totalTickets: 1,
        settlement: 'free',
        paymentMethod: 'cash',
        currency: 'TWD',
      },
      createdAt: '2026-12-20T00:00:00.000Z',
      updatedAt: '2026-12-20T00:00:00.000Z',
    });
    assert.equal(order.totalAmount, 0);
    assert.equal(order.quantity, 1);
    assert.equal(order.status, 'confirmed');
    assert.equal(order.paymentMethod, 'cash');
    assert.equal(order.currency, 'TWD');
  });

  it('keeps a paid demo amount instead of treating it as free', () => {
    const order = toPortalOrder({
      id: 'order_paid',
      eventId: 'event_mc_forged_light',
      userId: 'user_demo',
      status: 'confirmed',
      data: {
        totalAmount: 800,
        totalTickets: 1,
        settlement: 'pay_on_site',
        paymentMethod: 'cash',
      },
      createdAt: '2026-12-20T00:00:00.000Z',
      updatedAt: '2026-12-20T00:00:00.000Z',
    });
    assert.equal(order.totalAmount, 800);
  });
});
