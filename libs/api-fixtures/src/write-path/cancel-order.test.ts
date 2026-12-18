import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { EventStackStore } from '../store';

import { resetOrderCancelIdempotencyStoreForTests } from './order-cancel-idempotency';

describe('cancel order write-path', () => {
  it('cancels a confirmed order with audit metadata', () => {
    const store = new EventStackStore();
    const created = store.createOrder({
      eventId: 'event_mc_forged_light',
      issueTickets: true,
      data: { tickets: { general: 1 }, settlement: 'free' },
    });
    assert.ok(!('error' in created));
    const cancelled = store.cancelOrder(created.id, {
      reason: 'changed plans',
      expectedVersion: 2,
      requestId: 'trace-cancel-1',
    });
    assert.ok(!('error' in cancelled));
    assert.equal(cancelled.status, 'cancelled');
    assert.equal(cancelled.data.cancellationReason, 'changed plans');
    assert.ok(typeof cancelled.data.cancelledAt === 'string');
    const audit = cancelled.data.audit as unknown[];
    assert.ok(Array.isArray(audit) && audit.length >= 1);
  });

  it('returns version conflict when expectedVersion mismatches', () => {
    const store = new EventStackStore();
    const created = store.createOrder({
      eventId: 'event_mc_forged_light',
      issueTickets: false,
    });
    assert.ok(!('error' in created));
    const conflict = store.cancelOrder(created.id, { expectedVersion: 99 });
    assert.ok('error' in conflict);
    assert.equal(conflict.error, 'version_conflict');
  });

  it('returns state conflict for already cancelled orders', () => {
    const store = new EventStackStore();
    const created = store.createOrder({
      eventId: 'event_mc_forged_light',
      issueTickets: false,
    });
    assert.ok(!('error' in created));
    const first = store.cancelOrder(created.id, {});
    assert.ok(!('error' in first));
    const second = store.cancelOrder(created.id, {});
    assert.ok('error' in second);
    assert.equal(second.error, 'state_conflict');
  });
});

describe('cancel idempotency isolation', () => {
  it('resets cancel idempotency store for tests', () => {
    resetOrderCancelIdempotencyStoreForTests();
    assert.ok(true);
  });
});