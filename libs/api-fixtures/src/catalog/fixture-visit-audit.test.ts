import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { loadFixtureEvents } from '../store.js';
import { isoDateInTimeZone, matchesCatalogVisitDate } from './visit-date.js';
import { parseEventClosureSchedule } from './closure.js';
import { resolveCatalogVisitSchedule } from './venue-schedules.js';

function exhibitionInOpenThatDay(
  event: ReturnType<typeof loadFixtureEvents>[number],
  visitDate: string
): boolean {
  const data = event.data as Record<string, unknown> | undefined;
  if (data?.kind !== 'exhibition') return false;
  const timeZone =
    typeof event.timezone === 'string' && event.timezone.includes('/')
      ? event.timezone
      : event.region === 'TOKYO'
        ? 'Asia/Tokyo'
        : 'Asia/Taipei';
  const runStart = isoDateInTimeZone(new Date(event.startDate), timeZone);
  const runEnd = isoDateInTimeZone(new Date(event.endDate), timeZone);
  const sessions = data.sessions;
  const hasSessions = Array.isArray(sessions) && sessions.length > 0;
  const visitSchedule = resolveCatalogVisitSchedule(data);
  return matchesCatalogVisitDate({
    visitDate,
    mode: 'open_that_day',
    runStartDate: runStart,
    runEndDate: runEnd,
    closures: parseEventClosureSchedule(data.closures),
    summaryOnly: data.summaryOnly === true,
    hasSessions,
    hoursConfirmed: visitSchedule?.hoursConfirmed,
    weeklyClosedWeekdays: visitSchedule?.weeklyClosedWeekdays,
    timeZone,
  });
}

describe('fixture visit audit (user-test dates)', () => {
  const events = loadFixtureEvents();

  it('returns multiple open_that_day hits on 2026-12-26 including NACT shojo', () => {
    const open = events.filter(event =>
      exhibitionInOpenThatDay(event, '2026-12-26')
    );
    assert.ok(
      open.length >= 5,
      `expected several open exhibitions on 2026-12-26, got ${open.length}`
    );
    assert.ok(
      open.some(event => event.id === 'event_ext_nact_shojo_manga'),
      'NACT shojo should be open before year-end closure'
    );
  });

  it('returns open_that_day hits on 2026-12-29 but excludes year-end NACT', () => {
    const open = events.filter(event =>
      exhibitionInOpenThatDay(event, '2026-12-29')
    );
    assert.ok(
      open.length >= 5,
      `expected several open exhibitions on 2026-12-29, got ${open.length}`
    );
    assert.equal(
      open.some(event => event.id === 'event_ext_nact_shojo_manga'),
      false
    );
    assert.ok(
      open.some(event => event.id.startsWith('event_ext_tfam_')),
      'TFAM rows should count when not on Monday'
    );
  });

  it('within_run count exceeds open_that_day on 2026-12-29', () => {
    const withinRun = events.filter(event => {
      const data = event.data as Record<string, unknown> | undefined;
      if (data?.kind !== 'exhibition') return false;
      const timeZone =
        event.region === 'TOKYO' ? 'Asia/Tokyo' : 'Asia/Taipei';
      const runStart = isoDateInTimeZone(new Date(event.startDate), timeZone);
      const runEnd = isoDateInTimeZone(new Date(event.endDate), timeZone);
      return matchesCatalogVisitDate({
        visitDate: '2026-12-29',
        mode: 'within_run',
        runStartDate: runStart,
        runEndDate: runEnd,
      });
    });
    const openThatDay = events.filter(event =>
      exhibitionInOpenThatDay(event, '2026-12-29')
    );
    assert.ok(withinRun.length >= 10);
    assert.ok(openThatDay.length > 0);
    assert.ok(withinRun.length > openThatDay.length);
  });
});