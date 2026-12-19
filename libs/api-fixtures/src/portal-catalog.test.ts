import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { loadFixtureEvents } from './store.js';
import {
  isAttendeePortalCatalogEvent,
  isMetalcraftPortalCatalogEvent,
} from './portal-catalog.js';

describe('portal catalog fixture filter', () => {
  it('includes Metalcraft program rows and excludes sample intel', () => {
    const events = loadFixtureEvents();
    const portal = events.filter(isMetalcraftPortalCatalogEvent);
    assert.ok(portal.length >= 8);
    assert.equal(portal.some(event => event.id === 'event_ext_tfam_ispy_love'), false);
    assert.equal(portal.every(event => event.source === 'metalcraft'), true);
    assert.ok(portal.some(event => event.id.startsWith('event_mc_')));
  });

  it('includes external exhibitions for attendee portal search', () => {
    const events = loadFixtureEvents();
    const portal = events.filter(isAttendeePortalCatalogEvent);
    assert.ok(portal.some(event => event.id === 'event_ext_tfam_ispy_love'));
    assert.ok(portal.some(event => event.id === 'event_ext_nact_shojo_manga'));
    assert.ok(portal.some(event => event.id.startsWith('event_mc_')));
    assert.ok(portal.some(event => event.id === 'event_nestjs'));
    assert.ok(portal.some(event => event.id === 'event_summer'));
    assert.equal(portal.some(event => event.id === 'event_archived'), false);
  });
});