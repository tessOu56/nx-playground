import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  IDEMPOTENCY_KEY_HEADER,
  IDEMPOTENT_REPLAYED_HEADER,
  REQUEST_ID_HEADER,
} from '@nx-playground/api-client/event-stack';

import {
  handleLabelledDemoRequest,
  resetLabelledDemoStore,
} from './labelled-demo-bff';

async function seedOrder(): Promise<string> {
  const create = await handleLabelledDemoRequest(
    new Request('https://demo/api/orders', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        [IDEMPOTENCY_KEY_HEADER]: 'seed-create',
        [REQUEST_ID_HEADER]: 'seed-req',
      },
      body: JSON.stringify({
        eventId: 'event_mc_forged_light',
        issueTickets: true,
        data: {
          tickets: { 'event_mc_forged_light-ticket': 1 },
          settlement: 'free',
        },
      }),
    })
  );
  assert.equal(create.status, 201);
  const order = (await create.json()) as { id: string };
  return order.id;
}

function cancelRequest(
  orderId: string,
  key: string,
  body: unknown = { reason: 'test' }
): Request {
  return new Request(`https://demo/api/orders/${orderId}/cancel`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      [IDEMPOTENCY_KEY_HEADER]: key,
      [REQUEST_ID_HEADER]: 'cancel-req',
    },
    body: JSON.stringify(body),
  });
}

describe('labelled-demo order cancel', () => {
  it('cancels with structured 200 and replays idempotent cancel', async () => {
    resetLabelledDemoStore();
    const orderId = await seedOrder();
    const first = await handleLabelledDemoRequest(
      cancelRequest(orderId, 'cancel-idem', { reason: 'duplicate-safe' })
    );
    const second = await handleLabelledDemoRequest(
      cancelRequest(orderId, 'cancel-idem', { reason: 'duplicate-safe' })
    );
    assert.equal(first.status, 200);
    assert.equal(second.status, 200);
    assert.equal(second.headers.get(IDEMPOTENT_REPLAYED_HEADER), 'true');
    const body = (await second.json()) as { status: string };
    assert.equal(body.status, 'cancelled');
  });

  it('returns 409 for idempotency payload mismatch', async () => {
    resetLabelledDemoStore();
    const orderId = await seedOrder();
    await handleLabelledDemoRequest(
      cancelRequest(orderId, 'cancel-conflict', { reason: 'a' })
    );
    const conflict = await handleLabelledDemoRequest(
      cancelRequest(orderId, 'cancel-conflict', { reason: 'b' })
    );
    assert.equal(conflict.status, 409);
    const parsed = (await conflict.json()) as { code: string };
    assert.equal(parsed.code, 'IDEMPOTENCY_KEY_REUSED');
  });

  it('returns 404 for unknown order', async () => {
    resetLabelledDemoStore();
    const missing = await handleLabelledDemoRequest(
      cancelRequest('order_missing', 'cancel-404')
    );
    assert.equal(missing.status, 404);
    const body = (await missing.json()) as { code: string };
    assert.equal(body.code, 'ORDER_NOT_FOUND');
  });

  it('returns 409 state conflict on second cancel without replay key', async () => {
    resetLabelledDemoStore();
    const orderId = await seedOrder();
    await handleLabelledDemoRequest(cancelRequest(orderId, 'cancel-once'));
    const conflict = await handleLabelledDemoRequest(
      cancelRequest(orderId, 'cancel-again-other-key')
    );
    assert.equal(conflict.status, 409);
    const body = (await conflict.json()) as {
      code: string;
      details?: { currentStatus: string };
    };
    assert.equal(body.code, 'ORDER_STATE_CONFLICT');
    assert.equal(body.details?.currentStatus, 'cancelled');
  });
});