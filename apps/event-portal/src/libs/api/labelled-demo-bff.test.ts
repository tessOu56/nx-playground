import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { IDEMPOTENCY_KEY_HEADER } from '@nx-playground/api-client/event-stack';

import {
  handleLabelledDemoRequest,
  resetLabelledDemoStore,
} from './labelled-demo-bff';

describe('labelled-demo BFF', () => {
  it('serves fixture catalog without Nest', async () => {
    resetLabelledDemoStore();

    const listed = await handleLabelledDemoRequest(
      new Request('https://nx-event-portal.vercel.app/api/events?limit=50')
    );
    assert.equal(listed.status, 200);
    assert.match(
      listed.headers.get('cache-control') ?? '',
      /stale-while-revalidate=300/
    );
    const catalog = (await listed.json()) as { items: { id: string }[] };
    assert.equal(
      catalog.items.some(event => event.id === 'event_mc_forged_light'),
      true
    );
  });

  it('creates orders and issues tickets without payments', async () => {
    resetLabelledDemoStore();
    const created = await handleLabelledDemoRequest(
      new Request('https://nx-event-portal.vercel.app/api/orders', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          [IDEMPOTENCY_KEY_HEADER]: 'test-create-order',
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
    assert.equal(created.status, 201);
    assert.equal(created.headers.get('cache-control'), 'no-store');
    const order = (await created.json()) as {
      id: string;
      status: string;
      tickets?: unknown[];
    };
    assert.equal(order.status, 'confirmed');
    assert.ok((order.tickets?.length ?? 0) >= 1);
    const tickets = await handleLabelledDemoRequest(
      new Request(
        `https://nx-event-portal.vercel.app/api/orders/${order.id}/tickets`
      )
    );
    assert.equal(tickets.status, 200);
    const payload = (await tickets.json()) as { items: unknown[] };
    assert.ok(payload.items.length >= 1);
  });

  it('returns 404 for unknown paths', async () => {
    const missing = await handleLabelledDemoRequest(
      new Request('https://nx-event-portal.vercel.app/api/unknown')
    );
    assert.equal(missing.status, 404);
  });
});
