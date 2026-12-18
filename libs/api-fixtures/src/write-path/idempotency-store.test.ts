import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { IdempotencyStore, payloadFingerprint } from './index';

describe('IdempotencyStore', () => {
  it('replays when key and fingerprint match', () => {
    const store = new IdempotencyStore({ maxEntries: 10, ttlMs: 60_000 });
    const fingerprint = payloadFingerprint({ eventId: 'e1' });
    store.remember('key-a', fingerprint, {
      status: 201,
      body: '{"id":"order-1"}',
      contentType: 'application/json',
    });
    const lookup = store.lookup('key-a', fingerprint);
    assert.equal(lookup.kind, 'replay');
    if (lookup.kind === 'replay') {
      assert.equal(lookup.entry.body, '{"id":"order-1"}');
    }
  });

  it('conflicts when key matches but payload differs', () => {
    const store = new IdempotencyStore();
    const fp1 = payloadFingerprint({ eventId: 'e1' });
    const fp2 = payloadFingerprint({ eventId: 'e2' });
    store.remember('key-a', fp1, {
      status: 201,
      body: '{}',
      contentType: 'application/json',
    });
    assert.equal(store.lookup('key-a', fp2).kind, 'conflict');
  });

  it('fingerprints are order-independent', () => {
    assert.equal(
      payloadFingerprint({ a: 1, b: 2 }),
      payloadFingerprint({ b: 2, a: 1 })
    );
  });
});