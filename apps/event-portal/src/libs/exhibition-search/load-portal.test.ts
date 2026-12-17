import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { resolvePortalExhibition } from './load-portal';

describe('resolvePortalExhibition', () => {
  it('returns ok for a fixture listing and missing for an unknown id', async () => {
    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = '';
    try {
      const found = await resolvePortalExhibition('event_mc_forged_light');
      assert.equal(found.status, 'ok');
      if (found.status === 'ok') {
        assert.equal(found.event.id, 'event_mc_forged_light');
      }

      const sampleIntel = await resolvePortalExhibition('event_ext_tfam_ispy_love');
      assert.equal(sampleIntel.status, 'ok');
      if (sampleIntel.status === 'ok') {
        assert.equal(sampleIntel.event.id, 'event_ext_tfam_ispy_love');
      }

      const missing = await resolvePortalExhibition('does-not-exist');
      assert.equal(missing.status, 'missing');
    } finally {
      if (previous === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = previous;
    }
  });
});
