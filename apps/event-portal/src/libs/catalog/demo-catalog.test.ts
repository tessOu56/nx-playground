import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isDemoCatalogEvent, splitDemoCatalogEvents } from './demo-catalog';

describe('demo catalog split', () => {
  it('keeps Taipei and Tokyo exhibitions in the main catalog', () => {
    assert.equal(
      isDemoCatalogEvent({
        id: 'event_ext_nact_shojo_manga',
        region: 'TOKYO',
        listingSource: 'nact-tokyo',
      }),
      false
    );
    assert.equal(
      isDemoCatalogEvent({
        id: 'event_mc_riverside_fair',
        region: 'TAIPEI',
        listingSource: 'metalcraft',
      }),
      false
    );
  });

  it('moves legacy technical and Taichung rows into demo events', () => {
    const split = splitDemoCatalogEvents([
      {
        id: 'event_nestjs',
        region: 'TAIPEI' as const,
        listingSource: 'legacy-seed',
      },
      {
        id: 'event_summer',
        listingSource: 'legacy-seed',
      },
      {
        id: 'event_ext_nact_shojo_manga',
        region: 'TOKYO' as const,
        listingSource: 'nact-tokyo',
      },
    ]);
    assert.deepEqual(
      split.demos.map(event => event.id),
      ['event_nestjs', 'event_summer']
    );
    assert.deepEqual(
      split.exhibitions.map(event => event.id),
      ['event_ext_nact_shojo_manga']
    );
  });
});
