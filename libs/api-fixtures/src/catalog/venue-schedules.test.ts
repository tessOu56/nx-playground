import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  applyVenueScheduleToCatalogData,
  VENUE_SCHEDULE_BY_SOURCE,
} from './venue-schedules.js';
import { matchesCatalogVisitDate } from './visit-date.js';
import { parseEventClosureSchedule } from './closure.js';

describe('venue schedule enrichment', () => {
  it('merges NACT year-end closure and clears summaryOnly', () => {
    const data = applyVenueScheduleToCatalogData(
      {
        kind: 'exhibition',
        source: 'nact-tokyo',
        summaryOnly: true,
        sessions: [],
      },
      'nact-tokyo'
    );
    assert.ok(data);
    assert.equal(data.summaryOnly, false);
    const schedule = parseEventClosureSchedule(data.closures);
    assert.ok(schedule?.periods.some(p => p.startDate === '2026-12-28'));
    const visitSchedule = data.visitSchedule as { weeklyClosedWeekdays?: number[] };
    assert.deepEqual(visitSchedule.weeklyClosedWeekdays, [2]);
  });

  it('keeps unknown scrape rows summary-only', () => {
    const data = applyVenueScheduleToCatalogData(
      { kind: 'exhibition', source: 'unknown-venue', summaryOnly: true },
      'unknown-venue'
    );
    assert.equal(data?.summaryOnly, true);
    assert.equal(data?.visitSchedule, undefined);
  });

  it('lists every fixture external source in the template map', () => {
    const externalSources = [
      'tfam-official',
      'huashan1914',
      'songshanculturalpark',
      'nact-tokyo',
      'mori-art-museum',
      'teien-art-museum',
      'mot-tokyo',
      '2121-design-sight',
    ];
    for (const source of externalSources) {
      assert.ok(
        VENUE_SCHEDULE_BY_SOURCE[source],
        `missing venue template for ${source}`
      );
    }
  });
});

describe('open_that_day with enriched venue rules', () => {
  it('excludes NACT on 2026-12-29 (Tuesday + year-end)', () => {
    const data = applyVenueScheduleToCatalogData(
      {
        kind: 'exhibition',
        source: 'nact-tokyo',
        summaryOnly: true,
      },
      'nact-tokyo'
    );
    const closures = parseEventClosureSchedule(data?.closures);
    const visit = data?.visitSchedule as { hoursConfirmed: boolean; weeklyClosedWeekdays: number[] };
    assert.equal(
      matchesCatalogVisitDate({
        visitDate: '2026-12-29',
        mode: 'open_that_day',
        runStartDate: '2026-10-28',
        runEndDate: '2027-02-08',
        closures,
        summaryOnly: false,
        hoursConfirmed: visit.hoursConfirmed,
        weeklyClosedWeekdays: visit.weeklyClosedWeekdays,
        timeZone: 'Asia/Tokyo',
      }),
      false
    );
  });

  it('includes NACT on 2026-12-26 before year-end closure', () => {
    const data = applyVenueScheduleToCatalogData(
      { kind: 'exhibition', source: 'nact-tokyo', summaryOnly: true },
      'nact-tokyo'
    );
    const closures = parseEventClosureSchedule(data?.closures);
    const visit = data?.visitSchedule as {
      hoursConfirmed: boolean;
      weeklyClosedWeekdays: number[];
    };
    assert.equal(
      matchesCatalogVisitDate({
        visitDate: '2026-12-26',
        mode: 'open_that_day',
        runStartDate: '2026-10-28',
        runEndDate: '2027-02-08',
        closures,
        summaryOnly: false,
        hoursConfirmed: visit.hoursConfirmed,
        weeklyClosedWeekdays: visit.weeklyClosedWeekdays,
        timeZone: 'Asia/Tokyo',
      }),
      true
    );
  });

  it('excludes 21_21 on the published New Year closure', () => {
    const data = applyVenueScheduleToCatalogData(
      { kind: 'exhibition', source: '2121-design-sight', summaryOnly: true },
      '2121-design-sight'
    );
    const closures = parseEventClosureSchedule(data?.closures);
    const visit = data?.visitSchedule as {
      hoursConfirmed: boolean;
      weeklyClosedWeekdays: number[];
    };
    const openOn = (visitDate: string) =>
      matchesCatalogVisitDate({
        visitDate,
        mode: 'open_that_day',
        runStartDate: '2026-08-28',
        runEndDate: '2027-01-11',
        closures,
        summaryOnly: false,
        hoursConfirmed: visit.hoursConfirmed,
        weeklyClosedWeekdays: visit.weeklyClosedWeekdays,
        timeZone: 'Asia/Tokyo',
      });
    assert.equal(openOn('2026-12-26'), true);
    assert.equal(openOn('2026-12-27'), false);
    assert.equal(openOn('2026-12-30'), false);
    assert.equal(openOn('2027-01-03'), false);
    assert.equal(openOn('2027-01-04'), true);
  });

  it('includes TFAM on 2026-12-29 (Tuesday) but not Monday', () => {
    const data = applyVenueScheduleToCatalogData(
      { kind: 'exhibition', source: 'tfam-official', summaryOnly: true },
      'tfam-official'
    );
    const visit = data?.visitSchedule as {
      hoursConfirmed: boolean;
      weeklyClosedWeekdays: number[];
    };
    assert.equal(
      matchesCatalogVisitDate({
        visitDate: '2026-12-29',
        mode: 'open_that_day',
        runStartDate: '2026-10-01',
        runEndDate: '2027-03-01',
        summaryOnly: false,
        hoursConfirmed: visit.hoursConfirmed,
        weeklyClosedWeekdays: visit.weeklyClosedWeekdays,
        timeZone: 'Asia/Taipei',
      }),
      true
    );
    assert.equal(
      matchesCatalogVisitDate({
        visitDate: '2026-12-28',
        mode: 'open_that_day',
        runStartDate: '2026-10-01',
        runEndDate: '2027-03-01',
        summaryOnly: false,
        hoursConfirmed: visit.hoursConfirmed,
        weeklyClosedWeekdays: visit.weeklyClosedWeekdays,
        timeZone: 'Asia/Taipei',
      }),
      false
    );
  });
});