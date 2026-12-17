import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  resolveSessionTicketSaleState,
  sessionAllowsNotifySignup,
  sessionAllowsPurchase,
} from './ticket-sale';

describe('resolveSessionTicketSaleState', () => {
  it('treats tickets-pending with no ticket types as not_on_sale', () => {
    const state = resolveSessionTicketSaleState({
      tags: ['tickets-pending'],
      session: { id: 's1' },
      tickets: [],
    });
    assert.equal(state, 'not_on_sale');
    assert.equal(sessionAllowsNotifySignup(state), true);
    assert.equal(sessionAllowsPurchase(state), false);
  });

  it('treats waitlist when seats are gone as sold_out_waitlist', () => {
    const state = resolveSessionTicketSaleState({
      session: { id: 's1' },
      tickets: [
        {
          id: 'w1',
          waitlist: true,
          status: 'sold_out',
          availableQuantity: 12,
        },
      ],
    });
    assert.equal(state, 'sold_out_waitlist');
    assert.equal(sessionAllowsNotifySignup(state), true);
    assert.equal(sessionAllowsPurchase(state), false);
  });

  it('treats active inventory as on_sale', () => {
    const state = resolveSessionTicketSaleState({
      session: { id: 's1' },
      tickets: [
        {
          id: 't1',
          status: 'selling',
          availableQuantity: 3,
          saleEndTime: '2099-01-01T00:00:00.000Z',
        },
      ],
    });
    assert.equal(state, 'on_sale');
    assert.equal(sessionAllowsPurchase(state), true);
  });

  it('honours explicit session saleState', () => {
    assert.equal(
      resolveSessionTicketSaleState({
        session: { saleState: 'not_on_sale' },
        tickets: [
          {
            id: 'bad',
            status: 'selling',
            availableQuantity: 9,
          },
        ],
      }),
      'not_on_sale'
    );
  });
});