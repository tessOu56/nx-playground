import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isoDateInTimeZone } from '@nx-playground/api-fixtures';

describe('Taipei and Tokyo local dates', () => {
  it('keeps the same UTC instant on different local dates across the two cities', () => {
    const instant = new Date('2026-12-29T15:30:00.000Z');
    assert.equal(isoDateInTimeZone(instant, 'Asia/Taipei'), '2026-12-29');
    assert.equal(isoDateInTimeZone(instant, 'Asia/Tokyo'), '2026-12-30');
  });

  it('rolls both cities to the next local date after Taipei midnight', () => {
    const instant = new Date('2026-12-29T16:30:00.000Z');
    assert.equal(isoDateInTimeZone(instant, 'Asia/Taipei'), '2026-12-30');
    assert.equal(isoDateInTimeZone(instant, 'Asia/Tokyo'), '2026-12-30');
  });
});
