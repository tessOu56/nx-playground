import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { QueryClient } from '@tanstack/react-query';

import {
  PORTAL_QUERY_DEFAULTS,
  shouldPersistPortalQuery,
} from './query-persist';

describe('portal query persistence filter', () => {
  const client = new QueryClient();

  function queryForKey(queryKey: unknown[]) {
    return client.getQueryCache().build(client, {
      queryKey,
      queryFn: async () => null,
    });
  }

  it('persists public catalog keys only', () => {
    assert.equal(
      shouldPersistPortalQuery(queryForKey(['events'])),
      true
    );
    assert.equal(
      shouldPersistPortalQuery(queryForKey(['event', 'event_mc_forged_light'])),
      true
    );
    assert.equal(
      shouldPersistPortalQuery(queryForKey(['orders'])),
      false
    );
    assert.equal(
      shouldPersistPortalQuery(queryForKey(['order', 'ord_1'])),
      false
    );
    assert.equal(
      shouldPersistPortalQuery(queryForKey(['tickets', 'order', 'ord_1'])),
      false
    );
  });

  it('extends gcTime for hydrated catalog cache', () => {
    assert.equal(PORTAL_QUERY_DEFAULTS.staleTime, 300_000);
    assert.equal(PORTAL_QUERY_DEFAULTS.gcTime, 1_800_000);
  });
});