import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  checkoutRequiresPaymentMethod,
  getScopedTotalAmount,
  getScopedTotalTickets,
  reconcileCheckoutScope,
  shouldShowOrderSummary,
  shouldShowPaymentSection,
} from './checkoutSelection';

import type { Event, Session } from '@/types';

const tokyoTickets: Session['tickets'] = [
  {
    id: 'event_mc_tokyo_showcase-ticket',
    name: '一般',
    description: '',
    price: 1500,
    totalQuantity: 180,
    availableQuantity: 180,
    status: 'selling',
    saleStartTime: '2027-01-01T00:00:00.000Z',
    saleEndTime: '2027-06-21T10:00:00.000Z',
  },
];

const anvilTickets: Session['tickets'] = [
  {
    id: 'event_mc_anvil_open-ticket',
    name: '工作坊席次',
    description: '',
    price: 1200,
    totalQuantity: 24,
    availableQuantity: 24,
    status: 'selling',
    saleStartTime: '2027-01-01T00:00:00.000Z',
    saleEndTime: '2027-04-25T06:00:00.000Z',
  },
];

const tokyoEvent: Event = {
  id: 'event_mc_tokyo_showcase',
  vendorId: 'vendor-1',
  title: 'Tokyo Craft Crossover',
  description: '',
  date: '2027-06-05',
  location: 'Tokyo',
  price: 1500,
  currency: 'JPY',
  image: '',
  likes: 0,
  attendees: 0,
  capacity: 180,
  category: '展覽',
  tags: [],
  status: 'upcoming',
  sessions: [
    {
      id: 'event_mc_tokyo_showcase-session',
      name: '展期',
      date: '2027-06-05',
      time: '10:00',
      capacity: 180,
      tickets: tokyoTickets,
    },
  ],
};

const anvilEvent: Event = {
  ...tokyoEvent,
  id: 'event_mc_anvil_open',
  title: 'Anvil Open',
  currency: 'TWD',
  price: 1200,
  sessions: [
    {
      id: 'event_mc_anvil_open-session',
      name: '上午場',
      date: '2027-04-25',
      time: '10:30',
      capacity: 24,
      tickets: anvilTickets,
    },
  ],
};

const noTicketEvent: Event = {
  ...anvilEvent,
  id: 'event_mc_ticket_tbd',
  sessions: [
    {
      id: 'event_mc_ticket_tbd-session',
      name: '待公告',
      date: '2027-10-01',
      time: '14:00',
      capacity: 0,
      saleState: 'not_on_sale',
      tickets: [],
    },
  ],
};

describe('checkoutSelection', () => {
  it('clears Tokyo ticket quantities when switching to another event', () => {
    const leaked = {
      eventId: 'event_mc_tokyo_showcase',
      selectedSession: 'event_mc_tokyo_showcase-session',
      selectedTickets: { 'event_mc_tokyo_showcase-ticket': 2 },
    };

    const reconciled = reconcileCheckoutScope(
      anvilEvent.id,
      anvilEvent.sessions,
      leaked
    );

    assert.equal(reconciled.eventId, anvilEvent.id);
    assert.equal(reconciled.selectedSession, null);
    assert.deepEqual(reconciled.selectedTickets, {});
    assert.equal(
      getScopedTotalTickets(anvilEvent, reconciled.selectedSession, reconciled.selectedTickets),
      0
    );
  });

  it('does not count ticket ids from another session on the same event', () => {
    const state = {
      eventId: anvilEvent.id,
      selectedSession: 'event_mc_anvil_open-session',
      selectedTickets: {
        'event_mc_anvil_open-ticket': 1,
        'event_mc_tokyo_showcase-ticket': 2,
      },
    };

    const reconciled = reconcileCheckoutScope(
      anvilEvent.id,
      anvilEvent.sessions,
      state
    );

    assert.deepEqual(reconciled.selectedTickets, {
      'event_mc_anvil_open-ticket': 1,
    });
    assert.equal(
      getScopedTotalAmount(anvilEvent, reconciled.selectedSession, reconciled.selectedTickets),
      1200
    );
  });

  it('hides order summary when the selected session has no ticket types', () => {
    assert.equal(
      shouldShowOrderSummary(noTicketEvent, 'event_mc_ticket_tbd-session'),
      false
    );
    assert.equal(
      shouldShowOrderSummary(anvilEvent, 'event_mc_anvil_open-session'),
      true
    );
    assert.equal(shouldShowOrderSummary(anvilEvent, null), true);
    assert.equal(shouldShowOrderSummary(noTicketEvent, null), false);
  });

  it('hides payment section for free ticket selections', () => {
    const freeEvent: Event = {
      ...anvilEvent,
      id: 'event_mc_riverside_fair',
      sessions: [
        {
          id: 'event_mc_riverside_fair-session',
          name: '市集日',
          date: '2027-03-07',
          time: '11:00',
          capacity: 500,
          tickets: [
            {
              id: 'event_mc_riverside_fair-ticket',
              name: '免費入場',
              description: '',
              price: 0,
              totalQuantity: 500,
              availableQuantity: 500,
              status: 'selling',
              saleStartTime: '2027-01-01T00:00:00.000Z',
              saleEndTime: '2027-03-07T01:00:00.000Z',
            },
          ],
        },
      ],
    };
    const sessionId = 'event_mc_riverside_fair-session';
    const tickets = { 'event_mc_riverside_fair-ticket': 1 };
    assert.equal(shouldShowOrderSummary(freeEvent, sessionId), true);
    assert.equal(shouldShowPaymentSection(freeEvent, sessionId, tickets), false);
    assert.equal(
      checkoutRequiresPaymentMethod(freeEvent, sessionId, tickets),
      false
    );
    assert.equal(
      shouldShowPaymentSection(anvilEvent, 'event_mc_anvil_open-session', {
        'event_mc_anvil_open-ticket': 1,
      }),
      true
    );
  });
});