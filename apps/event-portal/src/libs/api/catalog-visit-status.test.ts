import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { loadFixtureEvents } from '@nx-playground/api-fixtures';

import type { Event } from '@/types';

import { catalogVisitAvailability } from './catalog-visit-status';
import { toPortalEvent } from './event-stack-map';

function portalEvent(id: string): Event {
  const row = loadFixtureEvents().find(event => event.id === id);
  assert.ok(row, id);
  return toPortalEvent({
    id: row.id,
    title: row.title,
    description: row.description,
    location: row.location,
    startDate: row.startDate,
    endDate: row.endDate,
    status: 'published',
    createdAt: '2027-01-01T00:00:00.000Z',
    updatedAt: '2027-01-01T00:00:00.000Z',
    tags: row.tags,
    data: row.data,
    source: row.source,
    sourceUrl: row.sourceUrl,
  });
}

describe('catalogVisitAvailability', () => {
  it('marks NACT shojo closed on 2026-12-29 year-end shutdown', () => {
    const event = portalEvent('event_ext_nact_shojo_manga');
    assert.equal(catalogVisitAvailability(event, '2026-12-29'), 'closed');
  });

  it('marks 21_21 hojoki closed on Tuesday 2026-12-29', () => {
    const event = portalEvent('event_ext_2121_hojoki');
    assert.equal(catalogVisitAvailability(event, '2026-12-29'), 'closed');
  });

  it('marks 21_21 hojoki closed on the New Year shutdown 2026-12-30', () => {
    const event = portalEvent('event_ext_2121_hojoki');
    assert.equal(catalogVisitAvailability(event, '2026-12-30'), 'closed');
    assert.equal(catalogVisitAvailability(event, '2026-12-26'), 'open');
  });

  it('marks TFAM I Spy Love open on 2026-12-29', () => {
    const event = portalEvent('event_ext_tfam_ispy_love');
    assert.equal(catalogVisitAvailability(event, '2026-12-29'), 'open');
  });

  it('keeps an in-run listing unknown when hours are not confirmed', () => {
    const event: Event = {
      ...portalEvent('event_ext_tfam_ispy_love'),
      id: 'event_hours_unknown',
      sessions: [],
      summaryOnly: true,
      visitSchedule: { hoursConfirmed: false },
    };
    assert.equal(catalogVisitAvailability(event, '2026-12-29'), 'unknown');
    assert.equal(catalogVisitAvailability(event, '2026-01-01'), 'outside');
  });
});
