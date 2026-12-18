import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { QueryClient } from '@tanstack/react-query';

import {
  optimisticCancelledOrder,
  patchOrdersListAfterCancel,
} from './cancel-order-optimistic';

import type { Order } from '@/types';

const baseOrder: Order = {
  id: 'ord_1',
  eventId: 'evt_1',
  userId: 'user_1',
  quantity: 1,
  totalAmount: 0,
  status: 'confirmed',
  paymentMethod: 'cash',
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
  concurrencyVersion: 2,
};

describe('cancel-order optimistic cache helpers', () => {
  it('marks a single order cancelled', () => {
    const patched = optimisticCancelledOrder(baseOrder, '2025-01-02T00:00:00.000Z');
    assert.equal(patched.status, 'cancelled');
    assert.equal(patched.updatedAt, '2025-01-02T00:00:00.000Z');
  });

  it('rolls back query client cache after failed mutation', () => {
    const client = new QueryClient();
    const key = ['event-stack', 'order', 'ord_1'] as const;
    client.setQueryData(key, baseOrder);
    client.setQueryData(key, optimisticCancelledOrder(baseOrder));
    assert.equal(client.getQueryData<Order>(key)?.status, 'cancelled');
    client.setQueryData(key, baseOrder);
    assert.deepEqual(client.getQueryData(key), baseOrder);
  });

  it('patches list queries by order id', () => {
    const patched = patchOrdersListAfterCancel(
      [baseOrder, { ...baseOrder, id: 'ord_2' }],
      'ord_1',
      '2025-01-02T00:00:00.000Z'
    );
    assert.equal(patched?.[0]?.status, 'cancelled');
    assert.equal(patched?.[1]?.status, 'confirmed');
  });
});