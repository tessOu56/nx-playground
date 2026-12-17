import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  formatEventClosureInline,
  parseEventClosureSchedule,
} from './closure';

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
});