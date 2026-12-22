import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { mergeDemoOrders } from './merge-demo-orders';
import type { EventStackOrder } from '@nx-playground/api-client/event-stack';

function order(
  id: string,
  createdAt: string,
  updatedAt: string,
  status = 'confirmed'
): EventStackOrder {
  return {
    id,
    eventId: 'event_mc_riverside_fair',
    userId: 'user_demo',
    status,
    data: {},
    createdAt,
    updatedAt,
  };
}

describe('mergeDemoOrders', () => {
  it('keeps a browser order the server list missed and prefers the newer status', () => {
    const remote = [
      order('order_old', '2026-12-19T00:00:00.000Z', '2026-12-19T00:00:00.000Z'),
      order(
        'order_cancel',
        '2026-12-18T00:00:00.000Z',
        '2026-12-20T01:00:00.000Z',
        'cancelled'
      ),
    ];
    const local = [
      order('order_local', '2026-12-20T02:00:00.000Z', '2026-12-20T02:00:00.000Z'),
      order(
        'order_cancel',
        '2026-12-18T00:00:00.000Z',
        '2026-12-18T00:00:00.000Z'
      ),
    ];
    const merged = mergeDemoOrders(remote, local);
    assert.deepEqual(
      merged.map(item => item.id),
      ['order_local', 'order_old', 'order_cancel']
    );
    assert.equal(merged[2]?.status, 'cancelled');
  });
});
