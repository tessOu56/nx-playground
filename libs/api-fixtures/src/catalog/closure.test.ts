import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  formatEventClosureInline,
  formatEventClosureLabeledInline,
  parseEventClosureSchedule,
} from './closure';
import {
  isIsoDateInClosureSchedule,
  matchesCatalogVisitDate,
} from './visit-date';

describe('event closure schedule', () => {
  it('parses structured closure periods', () => {
    const schedule = parseEventClosureSchedule({
      periods: [
        {
          startDate: '2026-12-28',
          endDate: '2027-01-05',
          note: {
            'zh-TW': '年末年始休館',
            en: 'Year-end holidays',
            ja: '年末年始休館',
          },
        },
      ],
    });
    assert.ok(schedule);
    assert.equal(schedule.periods.length, 1);
  });

  it('flags visit dates inside closure periods', () => {
    const schedule = parseEventClosureSchedule({
      periods: [{ startDate: '2026-12-28', endDate: '2027-01-05' }],
    });
    assert.equal(isIsoDateInClosureSchedule(schedule, '2026-12-30'), true);
    assert.equal(isIsoDateInClosureSchedule(schedule, '2026-12-27'), false);
    assert.equal(
      matchesCatalogVisitDate({
        visitDate: '2026-12-30',
        mode: 'within_run',
        runStartDate: '2026-10-28',
        runEndDate: '2027-02-08',
        closures: schedule,
      }),
      true
    );
    assert.equal(
      matchesCatalogVisitDate({
        visitDate: '2026-12-30',
        mode: 'open_that_day',
        runStartDate: '2026-10-28',
        runEndDate: '2027-02-08',
        closures: schedule,
      }),
      false
    );
  });

  it('formats closure next to run dates for zh-TW', () => {
    const schedule = parseEventClosureSchedule({
      periods: [
        {
          startDate: '2026-12-28',
          endDate: '2027-01-05',
          note: { 'zh-TW': '年末年始休館' },
        },
      ],
    });
    const line = formatEventClosureInline(
      schedule,
      'zh-TW',
      'Asia/Tokyo'
    );
    assert.ok(line?.includes('年末年始休館'));
  });

  it('does not duplicate the closure label for NACT-style summaries', () => {
    const schedule = parseEventClosureSchedule({
      periods: [
        {
          startDate: '2026-12-28',
          endDate: '2027-01-05',
          note: { 'zh-TW': '年末年始休館（國立美術館官網公告）' },
        },
      ],
      summary: {
        'zh-TW': '休館：12/28–1/5 年末年始',
        en: 'Closed Dec 28–Jan 5 (year-end)',
        ja: '休館：12/28–1/5 年末年始',
      },
    });
    const labeled = formatEventClosureLabeledInline(
      schedule,
      'zh-TW',
      'Asia/Tokyo'
    );
    assert.equal(labeled, '休館：12/28–1/5 年末年始');
    assert.equal((labeled?.match(/休館/g) ?? []).length, 1);
    const labeledEn = formatEventClosureLabeledInline(
      schedule,
      'en',
      'Asia/Tokyo'
    );
    assert.equal(labeledEn, 'Closed：Dec 28–Jan 5 (year-end)');
    assert.equal((labeledEn?.match(/Closed/gi) ?? []).length, 1);
  });
});