import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  allowedTransitionsFrom,
  validateOrderCancelTransition,
} from './order-state-machine';

describe('validateOrderCancelTransition', () => {
  it('allows pending and confirmed -> cancelled', () => {
    assert.deepEqual(validateOrderCancelTransition('pending'), { ok: true });
    assert.deepEqual(validateOrderCancelTransition('confirmed'), { ok: true });
  });

  it('rejects cancelled and terminal statuses', () => {
    const cancelled = validateOrderCancelTransition('cancelled');
    assert.equal(cancelled.ok, false);
    if (!cancelled.ok) {
      assert.equal(cancelled.code, 'ORDER_STATE_CONFLICT');
      assert.deepEqual(cancelled.allowedTransitions, []);
    }

    const refunded = validateOrderCancelTransition('refunded');
    assert.equal(refunded.ok, false);
    if (!refunded.ok) {
      assert.equal(refunded.currentStatus, 'refunded');
    }
  });

  it('reports allowed transitions helper for cancellable states', () => {
    assert.deepEqual(allowedTransitionsFrom('pending'), ['cancelled']);
    assert.deepEqual(allowedTransitionsFrom('cancelled'), []);
  });
});