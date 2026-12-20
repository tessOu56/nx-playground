import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { checkoutPresentationMode } from '../catalog/checkout-presentation';
import { canSellTicket } from '../utils/eventUtils';

import { toPortalEvent } from './event-stack-map';
import type { EventStackEvent } from '@nx-playground/api-client/event-stack';

const soldOutEvent = {
  id: 'event_sold_out',
  title: 'Sold out demo',
  description: '',
  location: 'Taipei',
  startDate: '2027-04-25T01:00:00.000Z',
  endDate: '2027-04-25T08:00:00.000Z',
  status: 'published',
  createdAt: '2026-12-20T00:00:00.000Z',
  updatedAt: '2026-12-20T00:00:00.000Z',
  data: {
    sessions: [
      {
        id: 'session-sold',
        name: '下午場',
        date: '2027-04-25',
        time: '14:30',
        capacity: 24,
        tickets: [
          {
            id: 'ticket-sold',
            name: '工作坊席次',
            description: '',
            price: 1200,
            totalQuantity: 24,
            availableQuantity: 0,
            status: 'sold_out',
            saleStartTime: '2027-01-01T00:00:00.000Z',
            saleEndTime: '2027-04-24T22:00:00.000Z',
          },
        ],
      },
    ],
  },
} satisfies EventStackEvent;

const waitlistEvent = {
  ...soldOutEvent,
  id: 'event_waitlist',
  data: {
    sessions: [
      {
        id: 'session-waitlist',
        name: '下午場（已額滿）',
        date: '2027-04-25',
        time: '14:30',
        capacity: 24,
        saleState: 'sold_out_waitlist',
        tickets: [
          {
            id: 'ticket-waitlist',
            name: '候補登記',
            description: '',
            price: 0,
            totalQuantity: 0,
            availableQuantity: 0,
            status: 'sold_out',
            waitlist: true,
            saleStartTime: '2027-01-01T00:00:00.000Z',
            saleEndTime: '2027-04-24T22:00:00.000Z',
          },
        ],
      },
    ],
  },
} satisfies EventStackEvent;

let orderPosts = 0;

const server = setupServer(
  http.get('https://demo.test/api/auth/get-session', () => {
    return new HttpResponse(null, { status: 500 });
  }),
  http.get('https://demo.test/api/events/:id', ({ params }) => {
    if (params.id === soldOutEvent.id) return HttpResponse.json(soldOutEvent);
    if (params.id === waitlistEvent.id) return HttpResponse.json(waitlistEvent);
    return HttpResponse.json({ message: 'missing' }, { status: 404 });
  }),
  http.post('https://demo.test/api/orders', () => {
    orderPosts += 1;
    return HttpResponse.json(
      { id: 'order_once', status: 'confirmed' },
      { status: 201 }
    );
  })
);

describe('checkout mocks for session, sold out, and waitlist', () => {
  before(() => {
    server.listen({ onUnhandledRequest: 'error' });
  });

  after(() => {
    server.close();
  });

  it('does not treat a session 500 as an order failure', async () => {
    orderPosts = 0;
    const session = await fetch('https://demo.test/api/auth/get-session');
    assert.equal(session.status, 500);

    const created = await fetch('https://demo.test/api/orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ eventId: 'event_mc_riverside_fair' }),
    });
    assert.equal(created.status, 201);
    assert.equal(orderPosts, 1);
  });

  it('keeps a sold-out ticket from being sold', async () => {
    const response = await fetch('https://demo.test/api/events/event_sold_out');
    assert.equal(response.status, 200);
    const event = toPortalEvent((await response.json()) as EventStackEvent);
    const ticket = event.sessions[0]?.tickets?.[0];
    assert.ok(ticket);
    assert.equal(ticket.availableQuantity, 0);
    assert.equal(
      canSellTicket(event.date, ticket.availableQuantity, ticket),
      false
    );
  });

  it('keeps a full session on waitlist notice and does not create an order', async () => {
    orderPosts = 0;
    const response = await fetch('https://demo.test/api/events/event_waitlist');
    const event = toPortalEvent((await response.json()) as EventStackEvent);
    assert.equal(
      checkoutPresentationMode(event, 'session-waitlist'),
      'waitlist'
    );
    assert.equal(orderPosts, 0);
  });
});
