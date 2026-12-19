import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { fetchPortalEvent, fetchPortalEvents } from './event-stack-fetch';

describe('labelled-demo catalog fallback', () => {
  it('lists Metalcraft demos and external exhibitions (no sample rows)', async () => {
    const previous = process.env.EVENT_STACK_LABELLED_DEMO_BFF;
    process.env.EVENT_STACK_LABELLED_DEMO_BFF = '1';
    try {
      const events = await fetchPortalEvents();
      assert.ok(events.length >= 8);
      assert.equal(events.every(event => event.sample !== true), true);
      assert.equal(events.some(event => event.id === 'event_ext_tfam_ispy_love'), true);
      assert.equal(
        events.some(event => event.id === 'event_ext_nact_shojo_manga'),
        true
      );
      assert.equal(
        events.some(event => event.id === 'event_mc_forged_light'),
        true
      );
      assert.equal(events.some(event => event.id.startsWith('event_mc_')), true);
      assert.equal(events.some(event => event.id === 'event_nestjs'), true);
      assert.equal(events.some(event => event.id === 'event_summer'), true);
      assert.equal(events.some(event => event.id === 'event_archived'), false);
      assert.equal(
        events
          .filter(event => event.listingSource !== 'legacy-seed')
          .every(
            event =>
              event.domainKind === 'exhibition' || event.domainKind === 'talk'
          ),
        true
      );
    } finally {
      if (previous === undefined) delete process.env.EVENT_STACK_LABELLED_DEMO_BFF;
      else process.env.EVENT_STACK_LABELLED_DEMO_BFF = previous;
    }
  });

  it('hides empty FAQ and keeps speakers on a published event', async () => {
    const previous = process.env.EVENT_STACK_LABELLED_DEMO_BFF;
    process.env.EVENT_STACK_LABELLED_DEMO_BFF = '1';
    try {
      const anvil = await fetchPortalEvent('event_mc_anvil_open');
      assert.ok(anvil.faq.length >= 1);
      assert.ok(anvil.speakers.length >= 1);
      const anvilTicket = anvil.sessions
        .flatMap(session => session.tickets)
        .find(ticket => ticket.id === 'event_mc_anvil_open-ticket');
      assert.equal(anvilTicket?.price, 1200);

      const forged = await fetchPortalEvent('event_mc_forged_light');
      assert.ok(forged.faq.length >= 1);
      assert.ok(forged.speakers.length >= 1);
      assert.equal(forged.price, 200);
      assert.ok(forged.venue.mapQuery);

      await assert.rejects(
        () => fetchPortalEvent('does-not-exist'),
        /not found/i
      );
    } finally {
      if (previous === undefined) delete process.env.EVENT_STACK_LABELLED_DEMO_BFF;
      else process.env.EVENT_STACK_LABELLED_DEMO_BFF = previous;
    }
  });
});
