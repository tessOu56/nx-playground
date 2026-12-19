import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  comparePortalDiscoveryEvents,
  sortPortalDiscoveryEvents,
} from './portal-discovery-sort';

import type { Event } from '../../types';

const NOW = new Date('2027-01-15T00:00:00.000Z');

function metalcraftEvent(
  id: string,
  date: string,
  region: 'TAIPEI' | 'TOKYO'
): Event {
  return {
    id,
    vendorId: 'v',
    title: id,
    description: '',
    date,
    location: region,
    price: 0,
    currency: 'TWD',
    image: '',
    likes: 0,
    attendees: 0,
    capacity: 10,
    category: '展覽',
    tags: [],
    status: 'upcoming',
    region,
    sessions: [],
  };
}

describe('portal-discovery-sort', () => {
  it('ranks active Taipei/Tokyo before ended legacy rows', () => {
    const endedTaichung: Event = {
      ...metalcraftEvent('event_summer', '2026-07-12', 'TAIPEI'),
      status: 'upcoming',
      endsAt: '2026-07-12T17:00:00.000Z',
      location: '台中市',
      sessions: [
        {
          id: 's',
          name: '下午場',
          date: '2026-07-12',
          time: '13:00',
          capacity: 40,
          tickets: [
            {
              id: 't',
              name: '免費',
              description: '',
              price: 0,
              totalQuantity: 40,
              availableQuantity: 0,
              status: 'stopped',
              saleStartTime: '2026-05-01T00:00:00.000Z',
              saleEndTime: '2026-07-11T16:00:00.000Z',
            },
          ],
        },
      ],
    };
    const taipei = metalcraftEvent(
      'event_mc_forged_light',
      '2027-04-10',
      'TAIPEI'
    );
    const tokyo = metalcraftEvent(
      'event_mc_tokyo_showcase',
      '2027-02-14',
      'TOKYO'
    );

    const sorted = sortPortalDiscoveryEvents(
      [endedTaichung, taipei, tokyo],
      NOW
    );
    assert.equal(sorted[0].id, 'event_mc_tokyo_showcase');
    assert.equal(sorted[1].id, 'event_mc_forged_light');
    assert.equal(sorted[2].id, 'event_summer');
  });

  it('orders upcoming featured regions by start date within tier', () => {
    const a = metalcraftEvent('a', '2027-06-01', 'TOKYO');
    const b = metalcraftEvent('b', '2027-03-01', 'TAIPEI');
    assert.ok(comparePortalDiscoveryEvents(b, a, NOW) < 0);
  });
});