import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { Event, Session } from '@/types';

import { checkoutPresentationMode } from './checkout-presentation';

function session(id: string, saleState: Session['saleState']): Session {
  return {
    id,
    eventId: 'event_mc_anvil_open',
    name: id,
    date: '2027-04-25',
    time: '10:30',
    capacity: 24,
    currentAttendees: 0,
    status: 'upcoming',
    saleState,
    tickets: [],
  };
}

function event(id: string, sessions: Session[]): Event {
  return {
    id,
    vendorId: 'mc',
    title: 'Anvil',
    description: '',
    date: '2027-04-25',
    location: '',
    price: 1200,
    image: '',
    likes: 0,
    attendees: 0,
    capacity: 24,
    category: 'workshop',
    tags: [],
    status: 'upcoming',
    sessions,
  };
}

describe('checkoutPresentationMode', () => {
  it('keeps a mixed event on register before a session is chosen', () => {
    const mixed = event('event_mc_anvil_open', [
      session('am', 'on_sale'),
      session('pm', 'sold_out_waitlist'),
    ]);
    assert.equal(checkoutPresentationMode(mixed, null), 'register');
    assert.equal(checkoutPresentationMode(mixed, 'am'), 'register');
    assert.equal(checkoutPresentationMode(mixed, 'pm'), 'waitlist');
  });

  it('uses notify copy for an event that is not on sale yet', () => {
    const pending = event('event_mc_ticket_tbd', [
      session('all-day', 'not_on_sale'),
    ]);
    assert.equal(checkoutPresentationMode(pending, null), 'notify');
    assert.equal(checkoutPresentationMode(pending, 'all-day'), 'notify');
  });
});
