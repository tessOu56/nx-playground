import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  isMetalcraftPortalCatalogEvent,
  loadFixtureEvents,
} from '@nx-playground/api-fixtures';

import { toPortalEvent } from '../api/event-stack-map';
import { catalogPriceLabel } from '../i18n/demo-copy';

import { formatMoney, resolveEventCurrency } from './currency';

describe('event money currency', () => {
  it('resolves JPY for Tokyo region', () => {
    assert.equal(
      resolveEventCurrency({ region: 'TOKYO', data: {} }),
      'JPY'
    );
    assert.equal(
      resolveEventCurrency({ region: 'TAIPEI', data: { currency: 'TWD' } }),
      'TWD'
    );
  });

  it('formats Tokyo showcase consistently on list and tickets', () => {
    const raw = loadFixtureEvents().find(e => e.id === 'event_mc_tokyo_showcase');
    assert.ok(raw);
    const event = toPortalEvent(raw!);
    assert.equal(event.currency, 'JPY');
    assert.equal(event.sessions[0]?.tickets[0]?.currency, 'JPY');
    assert.equal(event.sessions[0]?.tickets[0]?.price, 2200);

    const listZh = catalogPriceLabel(event, 'zh-TW');
    const ticketZh = formatMoney(2200, 'JPY', 'zh-TW');
    assert.match(listZh, /2,?200/);
    assert.match(ticketZh, /2,?200/);
    assert.doesNotMatch(listZh, /NT\$/);
    assert.doesNotMatch(ticketZh, /NT\$/);
    assert.match(listZh, /¥|JPY/);
    assert.match(ticketZh, /¥|JPY/);
  });

  it('keeps TWD on Taipei Metalcraft rows', () => {
    const events = loadFixtureEvents().filter(isMetalcraftPortalCatalogEvent);
    for (const raw of events) {
      const event = toPortalEvent(raw);
      assert.equal(event.currency, event.region === 'TOKYO' ? 'JPY' : 'TWD');
      for (const session of event.sessions) {
        for (const ticket of session.tickets) {
          assert.equal(ticket.currency, event.currency);
        }
      }
    }
  });
});