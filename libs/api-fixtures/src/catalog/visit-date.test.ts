import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseEventClosureSchedule } from './closure.js';
import { matchesCatalogVisitDate } from './visit-date.js';

const shojoClosures = parseEventClosureSchedule({
  periods: [{ startDate: '2026-12-28', endDate: '2027-01-05' }],
});

describe('matchesCatalogVisitDate open_that_day contract', () => {
  it('excludes NACT shojo manga on 2026-12-29 (year-end closure)', () => {
    assert.equal(
      matchesCatalogVisitDate({
        visitDate: '2026-12-29',
        mode: 'open_that_day',
        runStartDate: '2026-10-28',
        runEndDate: '2027-02-08',
        closures: shojoClosures,
        summaryOnly: true,
      }),
      false
    );
  });

  it('excludes exhibitions that have not started yet', () => {
    assert.equal(
      matchesCatalogVisitDate({
        visitDate: '2026-12-29',
        mode: 'open_that_day',
        runStartDate: '2027-04-10',
        runEndDate: '2027-06-01',
        summaryOnly: true,
        hasSessions: false,
      }),
      false
    );
  });

  it('excludes ended exhibitions', () => {
    assert.equal(
      matchesCatalogVisitDate({
        visitDate: '2026-12-29',
        mode: 'open_that_day',
        runStartDate: '2026-07-01',
        runEndDate: '2026-11-30',
        summaryOnly: false,
      }),
      false
    );
  });

  it('excludes summary-only listings with unknown daily hours', () => {
    assert.equal(
      matchesCatalogVisitDate({
        visitDate: '2026-12-29',
        mode: 'open_that_day',
        runStartDate: '2026-10-01',
        runEndDate: '2027-03-01',
        summaryOnly: true,
        hasSessions: false,
      }),
      false
    );
  });

  it('keeps a ticketed Metalcraft day when inside the run', () => {
    assert.equal(
      matchesCatalogVisitDate({
        visitDate: '2027-04-25',
        mode: 'open_that_day',
        runStartDate: '2027-04-25',
        runEndDate: '2027-04-25',
        summaryOnly: false,
        hasSessions: true,
      }),
      true
    );
  });

  it('still allows within_run for summary-only listings', () => {
    assert.equal(
      matchesCatalogVisitDate({
        visitDate: '2026-12-29',
        mode: 'within_run',
        runStartDate: '2026-10-01',
        runEndDate: '2027-03-01',
        summaryOnly: true,
      }),
      true
    );
  });
});