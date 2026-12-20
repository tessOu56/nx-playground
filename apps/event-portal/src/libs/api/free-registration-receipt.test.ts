import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { IDEMPOTENCY_KEY_HEADER } from '@nx-playground/api-client/event-stack';

import { demoOrderItemsFromSnapshot } from './demo-order-store';
import {
  handleLabelledDemoRequest,
  resetLabelledDemoStore,
} from './labelled-demo-bff';
import { toPortalOrder } from './map-event-stack-order';

const freePayload = {
  eventId: 'event_mc_riverside_fair',
  issueTickets: true,
  data: {
    sessionId: 'event_mc_riverside_fair-session',
    tickets: { 'event_mc_riverside_fair-ticket': 1 },
    settlement: 'free',
    paymentMethod: 'cash',
    totalAmount: 0,
    totalTickets: 1,
    currency: 'TWD',
  },
};

function orderRequest(key: string, body: unknown = freePayload): Request {
  return new Request('https://nx-event-portal.vercel.app/api/orders', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      [IDEMPOTENCY_KEY_HEADER]: key,
    },
    body: JSON.stringify(body),
  });
}

async function readOrder(orderId: string) {
  const response = await handleLabelledDemoRequest(
    new Request(`https://nx-event-portal.vercel.app/api/orders/${orderId}`)
  );
  assert.equal(response.status, 200);
  return response.json();
}

async function readTickets(orderId: string) {
  const response = await handleLabelledDemoRequest(
    new Request(
      `https://nx-event-portal.vercel.app/api/orders/${orderId}/tickets`
    )
  );
  assert.equal(response.status, 200);
  return response.json() as Promise<{
    items: Array<{ id: string; status: string; type: string }>;
    total: number;
  }>;
}

describe('free registration receipt', () => {
  it('issues one ticket that can be read back without a new order', async () => {
    resetLabelledDemoStore();
    const created = await handleLabelledDemoRequest(orderRequest('free-once'));
    assert.equal(created.status, 201);
    const body = (await created.json()) as {
      id: string;
      status: string;
      data: { totalAmount: number; settlement: string };
      tickets: Array<{ id: string; status: string }>;
    };
    assert.equal(body.status, 'confirmed');
    assert.equal(body.data.settlement, 'free');
    assert.equal(body.data.totalAmount, 0);
    assert.equal(body.tickets.length, 1);
    assert.equal(body.tickets[0]?.status, 'issued');

    const order = await readOrder(body.id);
    const tickets = await readTickets(body.id);
    assert.equal(order.id, body.id);
    assert.equal(tickets.total, 1);
    assert.equal(tickets.items[0]?.id, body.tickets[0]?.id);

    const portal = toPortalOrder(order);
    assert.equal(portal.totalAmount, 0);
    assert.equal(portal.status, 'confirmed');

    const lines = demoOrderItemsFromSnapshot({
      order,
      tickets: tickets.items,
    });
    assert.equal(lines.length, 1);
    assert.equal(lines[0]?.ticketTypeName, '免費入場');
    assert.equal(lines[0]?.ticketId, body.tickets[0]?.id);
    assert.equal(lines[0]?.unitPrice, 0);
  });

  it('replays the same free order and ticket instead of issuing another', async () => {
    resetLabelledDemoStore();
    const first = await handleLabelledDemoRequest(orderRequest('free-replay'));
    const second = await handleLabelledDemoRequest(orderRequest('free-replay'));
    assert.equal(first.status, 201);
    assert.equal(second.status, 201);
    const a = (await first.json()) as {
      id: string;
      tickets: Array<{ id: string }>;
    };
    const b = (await second.json()) as {
      id: string;
      tickets: Array<{ id: string }>;
    };
    assert.equal(b.id, a.id);
    assert.equal(b.tickets[0]?.id, a.tickets[0]?.id);
    const tickets = await readTickets(a.id);
    assert.equal(tickets.total, 1);
  });
});
