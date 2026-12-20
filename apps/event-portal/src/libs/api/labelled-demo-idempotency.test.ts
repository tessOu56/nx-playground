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

const basePayload = {
  eventId: 'event_mc_forged_light',
  issueTickets: true,
  data: {
    tickets: { 'event_mc_forged_light-ticket': 1 },
    settlement: 'free',
  },
};

function orderRequest(
  key: string,
  body: unknown,
  requestId = 'client-req-1'
): Request {
  return new Request('https://nx-event-portal.vercel.app/api/orders', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      [IDEMPOTENCY_KEY_HEADER]: key,
      [REQUEST_ID_HEADER]: requestId,
    },
    body: JSON.stringify(body),
  });
}

describe('labelled-demo order idempotency', () => {
  it('first write succeeds with echoed X-Request-Id', async () => {
    resetLabelledDemoStore();
    const created = await handleLabelledDemoRequest(
      orderRequest('idem-first', basePayload, 'trace-abc')
    );
    assert.equal(created.status, 201);
    assert.equal(created.headers.get(REQUEST_ID_HEADER), 'trace-abc');
    const order = (await created.json()) as { id: string };
    assert.ok(order.id);
  });

  it('replays the same response for duplicate key + payload', async () => {
    resetLabelledDemoStore();
    const first = await handleLabelledDemoRequest(
      orderRequest('idem-dup', basePayload)
    );
    const second = await handleLabelledDemoRequest(
      orderRequest('idem-dup', basePayload)
    );
    assert.equal(first.status, 201);
    assert.equal(second.status, 201);
    assert.equal(second.headers.get(IDEMPOTENT_REPLAYED_HEADER), 'true');
    const a = await first.json();
    const b = await second.json();
    assert.deepEqual(a, b);
  });

  it('returns one order when the same key arrives twice at once', async () => {
    resetLabelledDemoStore();
    const [first, second] = await Promise.all([
      handleLabelledDemoRequest(orderRequest('idem-race', basePayload)),
      handleLabelledDemoRequest(orderRequest('idem-race', basePayload)),
    ]);
    assert.equal(first.status, 201);
    assert.equal(second.status, 201);
    const a = (await first.json()) as { id: string };
    const b = (await second.json()) as { id: string };
    assert.equal(a.id, b.id);
    const replays = [first, second].filter(
      response => response.headers.get(IDEMPOTENT_REPLAYED_HEADER) === 'true'
    );
    assert.equal(replays.length, 1);
  });

  it('returns 409 when the same key is reused with a different payload', async () => {
    resetLabelledDemoStore();
    await handleLabelledDemoRequest(orderRequest('idem-conflict', basePayload));
    const conflict = await handleLabelledDemoRequest(
      orderRequest('idem-conflict', {
        ...basePayload,
        eventId: 'event_other',
      })
    );
    assert.equal(conflict.status, 409);
    const body = (await conflict.json()) as { code: string; requestId: string };
    assert.equal(body.code, 'IDEMPOTENCY_KEY_REUSED');
    assert.ok(body.requestId);
  });

  it('returns structured 400 with requestId for invalid payload', async () => {
    resetLabelledDemoStore();
    const invalid = await handleLabelledDemoRequest(
      orderRequest('idem-bad', { issueTickets: true })
    );
    assert.equal(invalid.status, 400);
    const body = (await invalid.json()) as {
      code: string;
      requestId: string;
    };
    assert.equal(body.code, 'VALIDATION_ERROR');
    assert.equal(invalid.headers.get(REQUEST_ID_HEADER), body.requestId);
  });
});